use serde_json::json;

use super::identity::{cari_pc, format_mac, normal_mac};
use crate::models::user::{hash_password, verify_password};
use crate::repositories::{member as member_repo, pc as pc_repo, sesi as sesi_repo};
use crate::services::sesi::sesi_service;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};

pub async fn selesai(st: &AppState, ip: &str, mac: &str) -> Result<serde_json::Value, String> {
    let pc = cari_pc(st, ip, mac).await.ok_or("IP PC tidak terdaftar")?;
    match pc
        .mac_address
        .as_deref()
        .map(str::trim)
        .filter(|m| !m.is_empty())
    {
        None => {
            let rapi = format_mac(mac);
            let _guard = st.write().await;
            pc_repo::set_mac(&st.pool, pc.id, &rapi)
                .await
                .map_err(|e| e.to_string())?;
        }
        Some(db_mac) => {
            if normal_mac(db_mac) != normal_mac(mac) {
                return Err("MAC address mismatch".into());
            }
        }
    }
    if let Some(sesi) = sesi_repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
    {
        sesi_service::tutup(st, sesi.id, "client").await?;
    }
    Ok(json!({"success": true, "message": "Sesi ditutup"}))
}

pub async fn afk_lock(
    st: &AppState,
    ip: &str,
    mac: &str,
    pin: Option<&str>,
) -> Result<serde_json::Value, String> {
    let pc = cari_pc(st, ip, mac).await.ok_or("IP PC tidak terdaftar")?;
    let sesi = sesi_repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Tidak ada sesi aktif di PC ini")?;
    if sesi.is_afk {
        return Ok(json!({"success": true, "message": "PC sudah dalam status AFK"}));
    }
    let hashed = if sesi.tipe == "guest" {
        let pin = pin.map(str::trim).unwrap_or("");
        if pin.is_empty() {
            return Err("PIN / Password tidak boleh kosong untuk tamu".into());
        }
        Some(hash_password(pin))
    } else {
        None
    };
    let _guard = st.write().await;
    sqlx::query("UPDATE sesi SET is_afk = 1, afk_pin = ?, afk_sejak = ? WHERE id = ?")
        .bind(hashed)
        .bind(db_str(now_db()))
        .bind(sesi.id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    let label = sesi
        .member_username
        .clone()
        .or_else(|| sesi.nama_guest.clone())
        .unwrap_or_else(|| "Guest".into());
    logger::rec(
        "system",
        "CLIENT_AFK_LOCKED",
        &format!("PC {} dikunci AFK oleh {label}", pc.kode),
    );
    Ok(json!({"success": true, "message": "PC berhasil dikunci untuk AFK"}))
}

pub async fn afk_unlock(
    st: &AppState,
    ip: &str,
    mac: &str,
    credential: &str,
) -> Result<serde_json::Value, String> {
    let pc = cari_pc(st, ip, mac).await.ok_or("IP PC tidak terdaftar")?;
    let sesi = sesi_repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Tidak ada sesi aktif di PC ini")?;
    if !sesi.is_afk {
        return Ok(json!({"success": true, "message": "PC tidak dalam status AFK"}));
    }
    let kredensial = credential.trim();
    if kredensial.is_empty() {
        return Err("Password akun atau PIN wajib diisi".into());
    }
    let mut valid = match sesi.afk_pin.as_deref() {
        Some(pin) => verify_password(pin, kredensial),
        None => false,
    };
    if !valid && sesi.tipe == "member" {
        if let Some(mid) = sesi.member_id {
            if let Ok(Some(m)) = member_repo::get_by_id(&st.pool, mid).await {
                valid = verify_password(&m.password_hash, kredensial);
            }
        }
    }
    if !valid {
        logger::rec(
            "system",
            "CLIENT_AFK_UNLOCK_FAILED",
            &format!("Gagal buka kunci AFK di PC {} (Kredensial salah)", pc.kode),
        );
        return Err("KREDENSIAL:Password akun atau PIN salah".into());
    }
    let _guard = st.write().await;
    sqlx::query("UPDATE sesi SET is_afk = 0, afk_pin = NULL, afk_sejak = NULL WHERE id = ?")
        .bind(sesi.id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(json!({"success": true, "message": "Kunci meja berhasil dibuka"}))
}
