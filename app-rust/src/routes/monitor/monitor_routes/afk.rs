//! Remote AFK lock/unlock.

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::json;

use super::common::{gagal, St};
use crate::middleware::auth::{self, Kasir};
use crate::models::user::hash_password;
use crate::repositories::pc as pc_repo;
use crate::repositories::sesi as sesi_repo;
use crate::utils::{http, logger};

pub async fn remote_afk_lock(
    State(state): St,
    kasir: Kasir,
    Path(pc_id): Path<i64>,
    body: Bytes,
) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    let data = http::parse_json(&body);
    let pin = data
        .get("pin")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if pin.is_empty() {
        return gagal(400, "PIN / Password kunci layar tidak boleh kosong");
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    let sesi = match sesi_repo::get_aktif_by_pc(&state.pool, pc.id).await {
        Ok(Some(s)) => s,
        _ => return gagal(400, "Tidak ada sesi aktif di PC ini"),
    };
    let now = crate::utils::time::db_str(crate::utils::time::now_db());
    let hash = hash_password(&pin);
    {
        let _guard = state.write().await;
        let _ = sqlx::query("UPDATE sesi SET is_afk = 1, afk_pin = ?, afk_sejak = ? WHERE id = ?")
            .bind(&hash)
            .bind(&now)
            .bind(sesi.id)
            .execute(&state.pool)
            .await;
    }
    state.commands.fast.push(pc.id, "afk_lock");
    logger::rec(
        &kasir.user.username,
        "REMOTE_AFK_LOCK",
        &format!(
            "PC {} dikunci AFK secara remote oleh kasir dengan PIN",
            pc.kode
        ),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Perintah kunci AFK berhasil dikirim ke {}", pc.kode)}),
    )
}

pub async fn remote_afk_unlock(State(state): St, kasir: Kasir, Path(pc_id): Path<i64>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    let sesi = match sesi_repo::get_aktif_by_pc(&state.pool, pc.id).await {
        Ok(Some(s)) => s,
        _ => return gagal(400, "Tidak ada sesi aktif di PC ini"),
    };
    {
        let _guard = state.write().await;
        let _ = sqlx::query(
            "UPDATE sesi SET is_afk = 0, afk_pin = NULL, afk_sejak = NULL WHERE id = ?",
        )
        .bind(sesi.id)
        .execute(&state.pool)
        .await;
    }
    state.commands.fast.push(pc.id, "afk_unlock");
    logger::rec(
        &kasir.user.username,
        "REMOTE_AFK_UNLOCK",
        &format!(
            "PC {} dibuka kunci AFK secara remote (Master Unlock) oleh kasir",
            pc.kode
        ),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Kunci AFK PC {} berhasil dibuka oleh kasir", pc.kode)}),
    )
}
