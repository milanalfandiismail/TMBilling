use serde_json::json;

use super::identity::{cari_pc, format_mac, normal_mac};
use crate::repositories::{pc as pc_repo, sesi as sesi_repo};
use crate::services::auth::login_throttle;
use crate::services::sesi::sesi_service;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::logger;

pub async fn admin_login(
    st: &AppState,
    ip: &str,
    mac: &str,
    username: &str,
    password: &str,
    peer: &str,
    agent: &str,
) -> Result<serde_json::Value, String> {
    if login_throttle::check(peer, username) {
        return Err("Terlalu banyak percobaan login. Coba lagi dalam 5 menit.".into());
    }
    let hasil = admin_login_inner(st, ip, mac, username, password, agent).await;
    match &hasil {
        Ok(_) => login_throttle::ok(peer, username),
        Err(_) => login_throttle::fail(peer, username),
    }
    hasil
}

async fn admin_login_inner(
    st: &AppState,
    ip: &str,
    mac: &str,
    username: &str,
    password: &str,
    agent: &str,
) -> Result<serde_json::Value, String> {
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
                return Err("Identitas PC tidak valid (MAC Mismatch)".into());
            }
        }
    }
    let user = crate::repositories::user::get_by_username(&st.pool, username)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Invalid admin credentials")?;
    let role = user.role();
    if !matches!(role, "admin" | "kasir") || !user.check_password(password).await {
        return Err("Invalid admin credentials".into());
    }
    if let Some(lama) = sesi_repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
    {
        sesi_service::tutup(st, lama.id, "system").await?;
    }
    {
        let _guard = st.write().await;
        pc_repo::set_admin_mode(&st.pool, pc.id, true)
            .await
            .map_err(|e| e.to_string())?;
    }
    let token = sesi_service::token_sesi();
    let display = match user.nama_lengkap.clone() {
        Some(n) if !n.is_empty() => n,
        _ => user.username.clone(),
    };
    sesi_service::buka_admin(st, pc.id, &display).await?;
    logger::audit(
        username,
        "CLIENT_ADMIN_LOGIN",
        &format!("Admin {username} login langsung di PC {}", pc.kode),
        None,
        "",
        agent,
    );
    Ok(json!({
        "success": true,
        "token_sesi": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "nama_lengkap": display,
            "role": role,
        }
    }))
}

pub async fn emergency_login(
    st: &AppState,
    ip: &str,
    mac: &str,
    username: &str,
    token: Option<&str>,
    request_ip: &str,
) -> Result<serde_json::Value, String> {
    let mut pc = cari_pc(st, ip, mac).await.ok_or("IP PC tidak terdaftar")?;
    let harapan = settings_service::get_or_create_emergency_token(st).await;
    let token_ok = token
        .map(|t| !t.is_empty() && t == harapan)
        .unwrap_or(false);
    let ip_ok = !request_ip.is_empty() && Some(request_ip) == pc.ip_address.as_deref();
    if !token_ok && !ip_ok {
        logger::rec(
            "system",
            "SECURITY_ALERT",
            &format!("Emergency login ditolak: token tidak valid (IP {ip})"),
        );
        return Err("TOKEN:Token emergency login tidak valid".into());
    }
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
    if let Some(lama) = sesi_repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
    {
        sesi_service::tutup(st, lama.id, "system").await?;
    }
    {
        let _guard = st.write().await;
        pc_repo::set_admin_mode(&st.pool, pc.id, true)
            .await
            .map_err(|e| e.to_string())?;
    }
    sesi_service::buka_admin(st, pc.id, "SYSTEM").await?;
    logger::rec(
        "system",
        "EMERGENCY_LOGIN",
        &format!(
            "PC {} ({ip}) emergency login activated by '{username}'",
            pc.kode
        ),
    );
    Ok(json!({"success": true, "message": "Emergency admin mode activated"}))
}
