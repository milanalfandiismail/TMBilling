use super::common::{pesan, St};
use crate::middleware::auth::{admin_only, Kasir};
use crate::repositories::game as game_repo;
use crate::services::game::game_service;
use crate::utils::http;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::{json, Value};

pub async fn archive(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match game_service::archive(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}

pub async fn restore(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match game_service::restore(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}

pub async fn hapus(
    State(state): St,
    kasir: Kasir,
    Path(id): Path<i64>,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let game = match game_repo::get_by_id(&state.pool, id).await {
        Ok(Some(g)) => g,
        Ok(None) => return http::err(404, "Game tidak ditemukan"),
        Err(e) => return http::err(500, e.to_string()),
    };
    let data = http::parse_json(&body);
    let confirm = data.get("confirm").map(|v| match v {
        Value::String(s) => s.trim().to_lowercase(),
        other => other.to_string().trim().to_lowercase(),
    });
    if confirm.as_deref() != Some(game.nama.to_lowercase().as_str()) {
        return http::err(400, "Ketik nama game untuk konfirmasi hapus permanen");
    }
    match game_service::delete(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}
