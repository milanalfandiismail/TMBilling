use super::common::{bool_field, month_now, str_field};
use crate::models::user::hash_password;
use crate::repositories::user as user_repo;
use crate::state::AppState;
use crate::utils::logger::audit;
use crate::utils::{time, validators};
use anyhow::Result;
use serde_json::Value;

pub async fn create(state: &AppState, data: &Value, operator: &str) -> Result<Value, String> {
    let username = validators::username(str_field(data, "username"), 3, 30)?;
    let password = validators::password(str_field(data, "password"), 6, 32)?;
    let nama = validators::text(
        str_field(data, "nama_lengkap"),
        0,
        100,
        "Nama lengkap",
        false,
    )?;
    let role = str_field(data, "role").trim().to_lowercase();
    let role = if role.is_empty() {
        "kasir".to_string()
    } else {
        role
    };
    if role != "admin" && role != "kasir" {
        return Err("Role harus 'admin' atau 'kasir'".into());
    }
    let aktif = bool_field(data, "aktif", true);

    if user_repo::find_by_username(&state.pool, &username)
        .await
        .ok()
        .flatten()
        .is_some()
    {
        return Err("Username sudah terdaftar".into());
    }

    let (kuota, sisa, reset) = if role == "kasir" {
        let kuota = validators::int_range(
            data.get("kuota_main_bulanan").unwrap_or(&Value::from(0)),
            0,
            720 * 60,
            "Kuota main bulanan (menit)",
        )?;
        let tz = crate::services::settings::settings_service::active_timezone(state).await;
        (kuota, kuota, Some(month_now(&tz)))
    } else {
        (0, 0, None)
    };

    let _guard = state.write().await;
    let result = sqlx::query(
        "INSERT INTO user (username, password_hash, nama_lengkap, role, aktif, dibuat_pada, \
         kuota_main_bulanan, sisa_kuota_menit, terakhir_reset_kuota) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&username)
    .bind(hash_password(&password))
    .bind(&nama)
    .bind(&role)
    .bind(aktif as i64)
    .bind(time::db_str(time::now_db()))
    .bind(kuota)
    .bind(sisa)
    .bind(&reset)
    .execute(&state.pool)
    .await;
    if let Err(e) = result {
        return Err(if e.to_string().contains("UNIQUE") {
            "Username sudah terdaftar".into()
        } else {
            e.to_string()
        });
    }

    let created = user_repo::find_by_username(&state.pool, &username)
        .await
        .ok()
        .flatten();
    let Some(user) = created else {
        return Err("User tidak ditemukan".into());
    };
    audit(
        operator,
        "TAMBAH_USER",
        &format!("Role:{role} | User:{username}"),
        None,
        "",
        "",
    );
    Ok(user.to_json())
}
