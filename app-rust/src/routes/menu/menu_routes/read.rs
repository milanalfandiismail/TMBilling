use crate::middleware::auth::{admin_only, Kasir};
use crate::services::menu::menu_service;
use crate::utils::http;
use axum::extract::State;
use axum::response::Response;
use serde_json::json;

use super::common::{gagal, St};

pub async fn list(State(state): St, _kasir: Kasir) -> Response {
    match menu_service::get_all(&state).await {
        Ok(rows) => http::json(
            200,
            json!({"success": true, "data": rows.iter().map(|m| m.to_json()).collect::<Vec<_>>()}),
        ),
        Err(e) => gagal(500, e),
    }
}

pub async fn archived(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match menu_service::get_archived(&state).await {
        Ok(rows) => http::json(200, json!({"success": true, "data": rows})),
        Err(e) => gagal(500, e),
    }
}
