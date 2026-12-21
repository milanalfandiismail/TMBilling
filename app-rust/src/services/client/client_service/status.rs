use chrono::Duration;
use serde_json::{json, Value};

use super::identity::{cari_pc, format_mac, normal_mac, shutdown_timer};
use super::payloads::{build_active_sesi_status_json, build_admin_status_json};
use super::ADMIN_GRACE_SECONDS;
use crate::repositories::{pc as pc_repo, sesi as sesi_repo};
use crate::services::blackout::blackout_service;
use crate::services::sesi::sesi_service;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{now_db, parse_dt};

pub async fn status(
    st: &AppState,
    ip: &str,
    mac: &str,
    role: Option<&str>,
) -> Result<Value, String> {
    let mut pc = match pc_repo::find_aktif_by_ip(&st.pool, ip)
        .await
        .map_err(|e| e.to_string())?
    {
        Some(pc) => pc,
        None => match cari_pc(st, ip, mac).await {
            Some(pc) if pc.aktif.unwrap_or(false) => pc,
            _ => {
                return Ok(json!({
                    "status": "kosong",
                    "message": "PC tidak dikenal",
                    "shutdown_timer": 180,
                }))
            }
        },
    };

    match pc
        .mac_address
        .as_deref()
        .map(str::trim)
        .filter(|m| !m.is_empty())
    {
        None => {
            let rapi = format_mac(mac);
            {
                let _guard = st.write().await;
                pc_repo::set_mac(&st.pool, pc.id, &rapi)
                    .await
                    .map_err(|e| e.to_string())?;
            }
            pc.mac_address = Some(rapi);
        }
        Some(db_mac) => {
            if normal_mac(db_mac) != normal_mac(mac) {
                return Err("Identitas PC tidak valid (MAC Mismatch)".into());
            }
        }
    }

    st.online.touch(pc.id);
    let now = now_db();

    let mut sesi = sesi_repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?;

    if let Some(s) = &sesi {
        if let Some(last) = s.last_sync.as_deref().and_then(parse_dt) {
            let ambang = blackout_service::threshold_default();
            if last < now - Duration::minutes(ambang) {
                blackout_service::deteksi(st, None).await?;
                sesi = sesi_repo::get_aktif_by_pc(&st.pool, pc.id)
                    .await
                    .map_err(|e| e.to_string())?;
            }
        }
    }
    st.uptime.set_billing(pc.id, sesi.is_some());

    let admin_role = matches!(role, Some("admin") | Some("emergency") | Some("system"));
    let is_launcher = matches!(role, Some("launcher"));

    if admin_role && !pc.is_admin_mode.unwrap_or(false) {
        logger::rec(
            "system",
            "REMOTE_LOGOUT",
            &format!("PC {} dipaksa logout admin/system oleh server", pc.kode),
        );
        return Ok(json!({"status": "kosong", "pc_kode": pc.kode, "command": "lock"}));
    }
    // Grace: satu poll `role=client` yang sudah terkirim sebelum login admin tidak
    // boleh mematikan mode admin yang baru dibuat.
    // Observer: role=launcher adalah background polling dari game launcher dan TIDAK boleh mematikan mode admin.
    let fresh_admin = sesi
        .as_ref()
        .and_then(|s| s.mulai_pada.as_deref().and_then(parse_dt))
        .map(|d| (now - d).num_seconds() < ADMIN_GRACE_SECONDS)
        .unwrap_or(false);
    if !admin_role && !is_launcher && pc.is_admin_mode.unwrap_or(false) && !fresh_admin {
        {
            let _guard = st.write().await;
            pc_repo::set_admin_mode(&st.pool, pc.id, false)
                .await
                .map_err(|e| e.to_string())?;
        }
        if let Some(s) = &sesi {
            if s.tipe == "admin" {
                let _ = sesi_service::tutup(st, s.id, "system").await;
                sesi = None;
            }
        }
        pc.is_admin_mode = Some(false);
    }

    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let mut res = if pc.is_admin_mode.unwrap_or(false) {
        build_admin_status_json(&pc, &sesi, &tz)
    } else if let Some(sesi_aktif) = sesi.clone() {
        build_active_sesi_status_json(st, &pc, sesi_aktif, role, now, &tz).await?
    } else {
        json!({
            "status": "kosong",
            "pc_kode": pc.kode,
            "shutdown_timer": shutdown_timer(st).await,
        })
    };

    if let Value::Object(map) = &mut res {
        map.insert(
            "polling_interval".into(),
            json!(settings_service::client_polling_interval(st).await),
        );
        if !map.contains_key("command") {
            let now_ms = chrono::Utc::now().timestamp_millis();
            while let Some(cmd) = st.commands.regular.pop(pc.id) {
                if cmd == "screenshot" && !st.screenshot_requests.aktif(pc.id, now_ms) {
                    continue;
                }
                // Perintah berstruktur (VNC) dikirim sebagai objek, bukan string.
                let nilai = serde_json::from_str::<serde_json::Value>(&cmd)
                    .ok()
                    .filter(|v| v.is_object())
                    .unwrap_or_else(|| json!(cmd));
                map.insert("command".into(), nilai);
                break;
            }
        }
    }
    Ok(res)
}
