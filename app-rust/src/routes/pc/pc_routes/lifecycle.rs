use super::common::{pesan, St};
use crate::middleware::auth::{admin_only, shift_required, Kasir};
use crate::services::pc::pc_service;
use crate::utils::http;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::json;

pub async fn archive(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match pc_service::archive(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}

pub async fn restore(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match pc_service::restore(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}

pub async fn reset_admin(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    match pc_service::reset_admin_mode(&state, id, &kasir.user.username).await {
        Ok(()) => http::json(
            200,
            json!({"success": true, "message": "Mode Admin dimatikan"}),
        ),
        Err(e) => pesan(e),
    }
}
