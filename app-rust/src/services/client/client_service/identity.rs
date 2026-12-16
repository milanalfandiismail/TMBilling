use serde_json::{json, Value};

use crate::models::pc::Pc;
use crate::repositories::pc as pc_repo;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::logger;

pub(super) fn normal_mac(mac: &str) -> String {
    mac.replace([':', '-', ' '], "")
        .to_uppercase()
        .trim()
        .to_string()
}

pub(super) fn format_mac(mac: &str) -> String {
    let clean = normal_mac(mac);
    if clean.len() != 12 {
        return clean;
    }
    clean
        .as_bytes()
        .chunks(2)
        .map(|c| String::from_utf8_lossy(c).to_string())
        .collect::<Vec<_>>()
        .join(":")
}

pub(super) async fn shutdown_timer(st: &AppState) -> i64 {
    let raw = settings_service::get_or(st, "auto_shutdown_timer_seconds", "180").await;
    raw.parse::<i64>().unwrap_or(180).clamp(30, 600)
}

pub(super) async fn cari_pc(st: &AppState, ip: &str, mac: &str) -> Option<Pc> {
    if let Ok(Some(meta)) = st.pc_network.resolve(&st.pool, ip, Some(mac)).await {
        if let Ok(Some(pc)) = pc_repo::get_by_id(&st.pool, meta.id).await {
            return Some(pc);
        }
    }
    if let Ok(Some(pc)) = pc_repo::find_aktif_by_ip(&st.pool, ip).await {
        return Some(pc);
    }
    let m = format_mac(mac);
    if m.is_empty() {
        return None;
    }
    pc_repo::find_by_mac(&st.pool, &m).await.ok().flatten()
}

pub async fn identify(st: &AppState, ip: &str, mac: &str) -> Result<Value, String> {
    logger::rec(
        "system",
        "IDENTIFY_START",
        &format!("PC coba kenalan: IP={ip}, MAC={mac}"),
    );
    let Some(pc) = pc_repo::find_aktif_by_ip(&st.pool, ip)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Err(format!("IP {ip} tidak dikenal server"));
    };
    let klien = normal_mac(mac);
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
            logger::rec(
                "system",
                "IDENTIFY_AUTO_REG",
                &format!("MAC PC {} otomatis didaftarkan: {rapi}", pc.kode),
            );
        }
        Some(db_mac) => {
            if normal_mac(db_mac) != klien {
                logger::rec(
                    "system",
                    "IDENTIFY_REJECTED",
                    &format!("Akses ditolak! IP {ip} terikat MAC {db_mac}, client kirim {klien}"),
                );
                return Err("PC tidak cocok (Security Mismatch)".into());
            }
        }
    }
    st.online.touch(pc.id);
    logger::rec(
        "system",
        "IDENTIFY_SUCCESS",
        &format!("PC {} berhasil diidentifikasi", pc.kode),
    );
    Ok(json!({
        "valid": true,
        "pc_kode": pc.kode,
        "grup": pc.grup_nama.clone().unwrap_or_else(|| "reguler".into()),
        "polling_interval": settings_service::client_polling_interval(st).await,
    }))
}
