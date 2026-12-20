use chrono::Duration;
use serde_json::{json, Value};

use super::identity::shutdown_timer;
use super::HEARTBEAT_PERSIST_SECONDS;
use crate::models::pc::Pc;
use crate::models::sesi::Sesi;
use crate::repositories::sesi as sesi_repo;
use crate::services::sesi::sesi_service;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::time::{db_str, format_clock, format_display, parse_dt};

fn sesi_json(sesi: &Sesi, sisa: i64, tz: &str) -> Value {
    let display = |raw: &Option<String>| {
        raw.as_deref()
            .and_then(parse_dt)
            .map(|d| format_display(d, tz))
    };
    let member = sesi.tipe == "member" && sesi.member_id.is_some();
    let dibuat = display(&sesi.member_dibuat);
    let kadaluarsa = display(&sesi.member_kadaluarsa);
    json!({
        "is_member": member,
        "member": if member {
            json!({
                "id": sesi.member_id,
                "username": sesi.member_username,
                "nama_lengkap": sesi.member_nama,
                "email": sesi.member_email,
                "no_hp": sesi.member_no_hp,
                "waktu_tersimpan": sisa,
                "grup": sesi.pc_grup_nama.clone().unwrap_or_else(|| "reguler".into()),
                "dibuat_pada": sesi.member_dibuat,
                "dibuat_pada_display": dibuat,
                "kadaluarsa_pada": sesi.member_kadaluarsa,
                "kadaluarsa_pada_display": kadaluarsa,
            })
        } else { Value::Null }
    })
}

pub(super) fn build_admin_status_json(pc: &Pc, sesi: &Option<Sesi>, tz: &str) -> Value {
    let system = sesi
        .as_ref()
        .and_then(|s| s.nama_guest.clone())
        .map(|n| n.trim().eq_ignore_ascii_case("SYSTEM"))
        .unwrap_or(false);
    json!({
        "status": if system { "system" } else { "admin" },
        "nama": sesi
            .as_ref()
            .and_then(|s| s.nama_guest.clone())
            .filter(|n| !n.trim().is_empty())
            .unwrap_or_else(|| "Admin".into()),
        "grup": if system { "SYSTEM" } else { "ADMIN" },
        "mulai": sesi
            .as_ref()
            .and_then(|s| s.mulai_pada.as_deref())
            .and_then(parse_dt)
            .map(|d| format_clock(d, tz)),
        "pc_kode": pc.kode,
        "shutdown_timer": 0,
    })
}

pub(super) async fn build_active_sesi_status_json(
    st: &AppState,
    pc: &Pc,
    sesi: Sesi,
    role: Option<&str>,
    now: chrono::NaiveDateTime,
    tz: &str,
) -> Result<Value, String> {
    let due = match sesi.last_sync.as_deref().and_then(parse_dt) {
        None => true,
        Some(last) => (now - last).num_seconds() >= HEARTBEAT_PERSIST_SECONDS,
    };
    if due {
        let batas = db_str(now - Duration::seconds(HEARTBEAT_PERSIST_SECONDS));
        let _guard = st.write().await;
        sqlx::query(
            "UPDATE sesi SET last_sync = ? WHERE id = ? AND status = 'aktif' \
             AND (last_sync IS NULL OR last_sync <= ?)",
        )
        .bind(db_str(now))
        .bind(sesi.id)
        .bind(batas)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;

        if sesi.member_id.is_some() {
            // Top-up bisa masuk antara pembacaan awal dan lock: hitung saldo dari
            // baris terbaru supaya nilai lama tidak menimpa tambahan waktu.
            match sesi_repo::get_aktif_by_id(&st.pool, sesi.id).await {
                Ok(Some(segar)) => {
                    sesi_service::sync_waktu_member(st, &segar).await;
                }
                Ok(None) => {}
                Err(e) => tracing::warn!("re-fetch sesi {} gagal: {e}", sesi.id),
            }
        }
    }

    let sisa = sesi.sisa_menit(now);
    let sisa_detik = sesi.sisa_detik(now);
    if sisa_detik <= 0 {
        let _ = sesi_service::tutup(st, sesi.id, "system").await;
        return Ok(json!({
            "status": "kosong",
            "message": "Waktu habis",
            "pc_kode": pc.kode,
            "shutdown_timer": shutdown_timer(st).await,
        }));
    }

    let mut body = json!({
        "status": if role == Some("admin") { "admin" } else { "aktif" },
        "sisa_waktu": sisa,
        "sisa_detik": sisa_detik,
        "nama": sesi.member_username.clone()
            .or_else(|| sesi.nama_guest.clone())
            .unwrap_or_else(|| "Guest".into()),
        "grup": pc.grup_nama.clone().unwrap_or_else(|| "reguler".into()),
        "pc_kode": pc.kode,
        "mulai": sesi
            .mulai_pada
            .as_deref()
            .and_then(parse_dt)
            .map(|d| format_clock(d, tz)),
        "is_afk": sesi.is_afk,
        "shutdown_timer": 0,
    });
    if let Value::Object(map) = sesi_json(&sesi, sisa, tz) {
        for (k, v) in map {
            map_insert(&mut body, k, v);
        }
    }
    Ok(body)
}

fn map_insert(target: &mut Value, key: String, value: Value) {
    if let Value::Object(map) = target {
        map.insert(key, value);
    }
}

pub async fn warnet_config(st: &AppState, host: &str) -> Value {
    let title = settings_service::get_or(st, "warnet_title", "TMBilling").await;
    let announcement = crate::utils::helpers::sanitize_html(
        &settings_service::get_or(st, "warnet_announcement", "").await,
    );
    let mut qris_path = settings_service::get_or(
        st,
        "qris_image_url",
        "/static/uploads/qris/default_qris.png",
    )
    .await;
    if !qris_path.starts_with('/') {
        qris_path = format!("/{}", qris_path.trim_start_matches('/'));
    }
    let base = {
        let configured = settings_service::get_or(st, "app_public_url", "").await;
        let chosen = if configured.is_empty() {
            host.to_string()
        } else {
            configured
        };
        chosen.trim_end_matches('/').to_string()
    };
    let paket = crate::repositories::paket::get_all(&st.pool, true, None, None)
        .await
        .map(|rows| rows.iter().map(|p| p.to_json()).collect::<Vec<_>>())
        .unwrap_or_default();
    let menu = crate::repositories::menu::get_all(&st.pool)
        .await
        .map(|rows| rows.iter().map(|m| m.to_json()).collect::<Vec<_>>())
        .unwrap_or_default();
    json!({
        "title": title,
        "announcement": announcement,
        "qris_url": format!("{base}{qris_path}"),
        "qris_path": qris_path,
        "paket": paket,
        "menu": menu,
    })
}
