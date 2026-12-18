use super::common::{bool_field, get, month_now, str_field};
use crate::models::user::hash_password;
use crate::repositories::user as user_repo;
use crate::state::AppState;
use crate::utils::logger::audit;
use crate::utils::validators;
use anyhow::Result;
use serde_json::Value;

pub async fn update(
    state: &AppState,
    id: i64,
    data: &Value,
    operator: &str,
) -> Result<Value, String> {
    let _guard = state.write().await;
    let Some(user) = user_repo::get_by_id(&state.pool, id).await.ok().flatten() else {
        return Err("User tidak ditemukan".into());
    };

    let new_role = if !str_field(data, "role").trim().is_empty() {
        str_field(data, "role").trim().to_lowercase()
    } else {
        user.role().to_string()
    };
    let new_aktif = if data.get("aktif").is_some() {
        bool_field(data, "aktif", user.active())
    } else {
        user.active()
    };
    if user.role() == "admin"
        && user.active()
        && (new_role != "admin" || !new_aktif)
        && user_repo::count_active_admins(&state.pool)
            .await
            .unwrap_or(0)
            <= 1
    {
        return Err("Tidak dapat menonaktifkan satu-satunya Admin tersisa!".into());
    }

    let mut username = user.username.clone();
    if !str_field(data, "username").is_empty() {
        let candidate = validators::username(str_field(data, "username"), 3, 30)?;
        if candidate != user.username {
            if user_repo::find_by_username(&state.pool, &candidate)
                .await
                .ok()
                .flatten()
                .is_some()
            {
                return Err("Username sudah dipakai oleh orang lain".into());
            }
            username = candidate;
        }
    }

    let nama = if data.get("nama_lengkap").is_some() {
        validators::text(
            str_field(data, "nama_lengkap"),
            0,
            100,
            "Nama lengkap",
            false,
        )?
    } else {
        user.nama_lengkap.clone().unwrap_or_default()
    };

    let mut role = user.role().to_string();
    let mut kuota = user.kuota_main_bulanan.unwrap_or(0);
    let mut sisa = user.sisa_kuota_menit.unwrap_or(0);
    let mut reset = user.terakhir_reset_kuota.clone();
    if !str_field(data, "role").trim().is_empty() {
        if new_role != "admin" && new_role != "kasir" {
            return Err("Role harus 'admin' atau 'kasir'".into());
        }
        role = new_role;
        if role == "admin" {
            kuota = 0;
            sisa = 0;
        }
    }
    if role == "kasir" && data.get("kuota_main_bulanan").is_some() {
        let baru = validators::int_range(
            data.get("kuota_main_bulanan").unwrap_or(&Value::from(0)),
            0,
            720 * 60,
            "Kuota main bulanan (menit)",
        )?;
        let selisih = baru - kuota;
        kuota = baru;
        sisa = if sisa == 0 {
            baru
        } else {
            (sisa + selisih).clamp(0, baru)
        };
        if reset.is_none() {
            let tz = crate::services::settings::settings_service::active_timezone(state).await;
            reset = Some(month_now(&tz));
        }
    }

    let aktif = if data.get("aktif").is_some() {
        new_aktif
    } else {
        user.active()
    };
    let password_hash = if !str_field(data, "password").is_empty() {
        Some(hash_password(&validators::password(
            str_field(data, "password"),
            6,
            32,
        )?))
    } else {
        None
    };

    sqlx::query(
        "UPDATE user SET username = ?, nama_lengkap = ?, role = ?, aktif = ?, \
         kuota_main_bulanan = ?, sisa_kuota_menit = ?, terakhir_reset_kuota = ?, \
         password_hash = COALESCE(?, password_hash) WHERE id = ?",
    )
    .bind(&username)
    .bind(&nama)
    .bind(&role)
    .bind(aktif as i64)
    .bind(kuota)
    .bind(sisa)
    .bind(&reset)
    .bind(&password_hash)
    .bind(id)
    .execute(&state.pool)
    .await
    .map_err(|e| e.to_string())?;

    if password_hash.is_some() || !aktif {
        crate::middleware::auth::revoke_user(state, id).await;
    }

    audit(
        operator,
        "UPDATE_USER",
        &format!("ID:{id} | User:{username}"),
        None,
        "",
        "",
    );
    get(state, id).await
}
