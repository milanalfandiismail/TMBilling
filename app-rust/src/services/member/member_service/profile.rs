use serde_json::{json, Value};

use super::helpers::{bentuk_json, grup_info, sisa_sesi};
use crate::models::user::hash_password;
use crate::repositories::{grup as grup_repo, member as repo};
use crate::services::mikrotik::mikrotik_service::sync_member;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};
use crate::utils::validators::{email, password, phone, text, username_lower};

pub async fn create(st: &AppState, body: &Value, operator: &str) -> Result<Value, String> {
    let _guard = st.write().await;
    let username = username_lower(body.get("username").and_then(|v| v.as_str()).unwrap_or(""))?;
    if repo::find_by_username(&st.pool, &username)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("Username sudah ada".into());
    }
    let raw_password = body.get("password").and_then(|v| v.as_str()).unwrap_or("");
    if raw_password.trim().is_empty() {
        return Err("Password wajib diisi".into());
    }
    let raw_password = password(raw_password, 4, 16)?;
    let nama = text(
        body.get("nama_lengkap")
            .and_then(|v| v.as_str())
            .unwrap_or(""),
        0,
        100,
        "Nama lengkap",
        false,
    )?;
    let email = email(body.get("email").and_then(|v| v.as_str()).unwrap_or(""))?;
    let no_hp = phone(body.get("no_hp").and_then(|v| v.as_str()).unwrap_or(""))?;

    let grup_raw = body
        .get("grup")
        .and_then(|v| v.as_str())
        .unwrap_or("reguler")
        .trim()
        .to_string();
    let grup = match grup_raw.parse::<i64>() {
        Ok(id) => grup_repo::get_by_id(&st.pool, id)
            .await
            .map_err(|e| e.to_string())?,
        Err(_) => grup_repo::find_by_nama(&st.pool, &grup_raw)
            .await
            .map_err(|e| e.to_string())?,
    }
    .ok_or("Grup member tidak valid")?;

    let hash = hash_password(&raw_password);
    let now = db_str(now_db());
    let id = repo::insert(
        &st.pool,
        repo::NewMember {
            username: &username,
            hash: &hash,
            nama: &nama,
            email: email.as_deref(),
            no_hp: no_hp.as_deref(),
            grup_id: grup.id,
            dibuat_pada: &now,
        },
    )
    .await
    .map_err(|e| {
        if e.to_string().contains("UNIQUE") {
            "Username sudah ada".to_string()
        } else {
            e.to_string()
        }
    })?;

    logger::audit_json(
        operator,
        "TAMBAH_MEMBER",
        &format!("Member baru: {username}"),
        Some("MEMBER"),
        "",
        "",
        json!({
            "username": username,
            "nama_lengkap": nama,
            "grup": grup.nama,
            "saldo_menit": 0,
            "no_hp": no_hp,
            "email": email,
        }),
    );
    sync_member(st, "add", username.clone(), Some(raw_password.clone())).await;
    Ok(json!({"id": id, "username": username}))
}

pub async fn update(st: &AppState, id: i64, body: &Value, operator: &str) -> Result<Value, String> {
    let _guard = st.write().await;
    let Some(mut m) = repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Err("Member tidak ditemukan".into());
    };
    let nama = match body.get("nama_lengkap") {
        Some(v) => text(v.as_str().unwrap_or(""), 0, 100, "Nama lengkap", false)?,
        None => m.nama_lengkap.clone().unwrap_or_default(),
    };
    let email_baru = match body.get("email") {
        Some(v) => email(v.as_str().unwrap_or(""))?,
        None => m.email.clone(),
    };
    let hp_baru = match body.get("no_hp") {
        Some(v) => phone(v.as_str().unwrap_or(""))?,
        None => m.no_hp.clone(),
    };
    let grup_id = match body.get("grup").and_then(|v| v.as_str()).map(str::trim) {
        Some(raw) if !raw.is_empty() => {
            let grup = match raw.parse::<i64>() {
                Ok(gid) => grup_repo::get_by_id(&st.pool, gid)
                    .await
                    .map_err(|e| e.to_string())?,
                Err(_) => grup_repo::find_by_nama(&st.pool, raw)
                    .await
                    .map_err(|e| e.to_string())?,
            }
            .ok_or("Grup tidak valid")?;
            grup.id
        }
        _ => m.grup_id,
    };
    let password_baru = body
        .get("password")
        .and_then(|v| v.as_str())
        .filter(|p| !p.trim().is_empty())
        .map(|raw| password(raw, 4, 16))
        .transpose()?;
    let hash = password_baru.as_deref().map(hash_password);

    repo::update_profile(
        &st.pool,
        id,
        &nama,
        email_baru.as_deref(),
        hp_baru.as_deref(),
        grup_id,
        hash.as_deref(),
    )
    .await
    .map_err(|e| e.to_string())?;

    m.nama_lengkap = Some(nama);
    m.email = email_baru;
    m.no_hp = hp_baru;
    m.grup_id = grup_id;

    logger::audit_json(
        operator,
        "EDIT_MEMBER",
        &format!("Data member {} diperbarui", m.username),
        Some("MEMBER"),
        "",
        "",
        json!({"username": m.username}),
    );
    sync_member(st, "update", m.username.clone(), password_baru).await;
    let sisa = sisa_sesi(&st.pool, id).await?;
    let grup = grup_info(&st.pool, m.grup_id).await?;
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    Ok(json!({
        "username": m.username,
        "member": bentuk_json(&m, sisa, &grup, tz.as_str()),
    }))
}
