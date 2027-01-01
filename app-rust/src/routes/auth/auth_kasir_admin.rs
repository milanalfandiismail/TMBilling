//! Endpoint admin-check kasir.

use super::auth_kasir::str_of;
use crate::services::auth::{auth_kasir_service, login_throttle};
use crate::state::AppState;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::{ConnectInfo, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;
use std::net::SocketAddr;
use std::sync::Arc;

pub async fn admin_check(
    State(state): State<Arc<AppState>>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let data = http::parse_json(&body);
    let username = str_of(&data, "username");
    let password = data
        .get("password")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let ip = auth_kasir_service::request_ip(&headers, peer);
    let agent = auth_kasir_service::user_agent(&headers);

    if login_throttle::check(&ip, &username) {
        return http::err(
            429,
            "Terlalu banyak percobaan login. Coba lagi dalam 5 menit.",
        );
    }
    match auth_kasir_service::validate_admin(&state.pool, &username, &password, &ip, &agent).await {
        Ok(user) => {
            login_throttle::ok(&ip, &username);
            http::json(
                200,
                json!({
                    "success": true,
                    "user": {"id": user.id, "username": user.username, "role": user.role()},
                    "message": format!("Halo {}, akses diberikan.", user.nama())
                }),
            )
        }
        Err(e) => {
            login_throttle::fail(&ip, &username);
            http::json(e.status, json!({"success": false, "error": e.message}))
        }
    }
}
