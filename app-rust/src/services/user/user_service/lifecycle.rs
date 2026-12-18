use super::common::{get, month_now};
use crate::repositories::user as user_repo;
use crate::state::AppState;
use crate::utils::logger::audit;
use anyhow::Result;
use serde_json::Value;

pub async fn archive(state: &AppState, id: i64, operator: &str) -> Result<(u16, Value), String> {
    let _guard = state.write().await;
    let Some(user) = user_repo::get_by_id(&state.pool, id).await.ok().flatten() else {
        return Err("User tidak ditemukan".into());
    };
    if user.role() == "admin"
        && user.active()
        && user_repo::count_active_admins(&state.pool)
            .await
            .unwrap_or(0)
            <= 1
    {
        return Err("Tidak dapat menonaktifkan satu-satunya Admin tersisa!".into());
    }
    if !user.active() {
        return Ok((
            200,
            serde_json::json!({"success": true, "message": "User sudah nonaktif"}),
        ));
    }
    sqlx::query("UPDATE user SET aktif = 0 WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await
        .map_err(|e| e.to_string())?;
    crate::middleware::auth::revoke_user(state, id).await;
    audit(
        operator,
        "ARSIP_USER",
        &format!("User:{} dinonaktifkan", user.username),
        None,
        "",
        "",
    );
    Ok((
        200,
        serde_json::json!({"success": true, "message": "User berhasil diarsipkan"}),
    ))
}

pub async fn restore(state: &AppState, id: i64, operator: &str) -> Result<(u16, Value), String> {
    let _guard = state.write().await;
    let Some(user) = user_repo::get_by_id(&state.pool, id).await.ok().flatten() else {
        return Err("User tidak ditemukan".into());
    };
    if user.active() {
        return Err("User tidak dalam arsip".into());
    }
    sqlx::query("UPDATE user SET aktif = 1 WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await
        .map_err(|e| e.to_string())?;
    audit(
        operator,
        "RESTORE_USER",
        &format!("User:{} dipulihkan dari arsip", user.username),
        None,
        "",
        "",
    );
    Ok((
        200,
        serde_json::json!({"success": true, "message": "User berhasil dipulihkan"}),
    ))
}

pub async fn delete(state: &AppState, id: i64, operator: &str) -> Result<Value, String> {
    let _guard = state.write().await;
    let Some(user) = user_repo::get_by_id(&state.pool, id).await.ok().flatten() else {
        return Err("User tidak ditemukan".into());
    };
    if user.role() == "admin"
        && user.active()
        && user_repo::count_active_admins(&state.pool)
            .await
            .unwrap_or(0)
            <= 1
    {
        return Err("Tidak dapat menghapus satu-satunya Admin tersisa!".into());
    }
    let (shift_count,): (i64,) =
        sqlx::query_as("SELECT COUNT(*) FROM shift_record WHERE kasir_id = ?")
            .bind(id)
            .fetch_one(&state.pool)
            .await
            .map_err(|e| e.to_string())?;
    if shift_count > 0 {
        return Err("User punya riwayat shift. Nonaktifkan saja.".into());
    }

    let mut tx = state.pool.begin().await.map_err(|e| e.to_string())?;
    sqlx::query("UPDATE transaksi SET user_id = NULL WHERE user_id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query("UPDATE sesi SET user_id = NULL WHERE user_id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query("DELETE FROM user WHERE id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;

    audit(
        operator,
        "HAPUS_USER",
        &format!("User:{} dihapus secara permanen", user.username),
        None,
        "",
        "",
    );
    Ok(serde_json::json!({"success": true, "message": "User berhasil dihapus"}))
}

pub async fn reset_kuota(state: &AppState, id: i64, operator: &str) -> Result<Value, String> {
    let _guard = state.write().await;
    let Some(user) = user_repo::get_by_id(&state.pool, id).await.ok().flatten() else {
        return Err("User tidak ditemukan".into());
    };
    if user.role() != "kasir" {
        return Err("Hanya akun kasir yang memiliki benefit kuota bermain".into());
    }
    let kuota = user.kuota_main_bulanan.unwrap_or(0);
    let tz = crate::services::settings::settings_service::active_timezone(state).await;
    sqlx::query("UPDATE user SET sisa_kuota_menit = ?, terakhir_reset_kuota = ? WHERE id = ?")
        .bind(kuota)
        .bind(month_now(&tz))
        .bind(id)
        .execute(&state.pool)
        .await
        .map_err(|e| e.to_string())?;
    audit(
        operator,
        "RESET_KUOTA_KASIR",
        &format!("Kuota bermain kasir {} direset ke {kuota}m", user.username),
        None,
        "",
        "",
    );
    get(state, id).await
}
