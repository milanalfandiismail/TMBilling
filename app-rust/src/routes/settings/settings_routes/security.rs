use super::common::audit;
use crate::middleware::auth::{admin_only, Kasir};
use crate::services::settings::{ip_whitelist, settings_service};
use crate::state::AppState;
use crate::utils::{http, validators};
use axum::body::Bytes;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use serde_json::json;
use std::sync::Arc;

pub async fn apikey(State(state): State<Arc<AppState>>, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    let value = match data.get("value").and_then(|v| v.as_str()) {
        Some(v) => match validators::text(v, 4, 128, "Client API Key", true) {
            Ok(v) => v,
            Err(e) => return http::err(400, &e),
        },
        None => return http::err(400, "Client API Key harus 4 sampai 128 karakter"),
    };
    if let Err(e) = settings_service::set(&state, "client_api_key", &value).await {
        return http::err(500, e.to_string());
    }
    if let Err(e) = crate::config::write_env_value(&state.cfg.root, "CLIENT_API_KEY", &value) {
        return http::err(500, format!("Gagal menulis .env: {e}"));
    }
    audit(
        &kasir.user.username,
        "SETTINGS_APIKEY_CHANGE",
        "User memperbarui CLIENT_API_KEY secara dinamis",
        None,
    );
    http::json(
        200,
        json!({"success": true, "message": "API Key berhasil diperbarui di .env"}),
    )
}

pub async fn timezone(State(state): State<Arc<AppState>>, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    let name = data
        .get("value")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if name.is_empty() {
        return http::err(400, "Timezone wajib diisi");
    }
    if name.parse::<chrono_tz::Tz>().is_err() {
        return http::err(400, format!("Timezone '{name}' tidak valid"));
    }
    if let Err(e) = settings_service::set(&state, "timezone", &name).await {
        return http::err(500, e.to_string());
    }
    audit(
        &kasir.user.username,
        "SETTINGS_TIMEZONE",
        &format!("Timezone diubah ke {name}"),
        None,
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Timezone diubah ke {name}")}),
    )
}

/// `POST /api/v1/kasir/settings/ip-whitelist/regenerate-token` (dipakai juga untuk `?token=`).
pub async fn regenerate_token(State(state): State<Arc<AppState>>, kasir: Kasir) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match ip_whitelist::regenerate_token(&state).await {
        Ok((token, version)) => {
            audit(
                &kasir.user.username,
                "IP_WHITELIST_TOKEN_REGEN",
                "Bypass token di-regenerate. Semua sesi remote di-invalidate.",
                None,
            );
            http::json(
                200,
                json!({"success": true, "token": token, "version": version}),
            )
        }
        Err(e) => http::err(500, e.to_string()),
    }
}

pub async fn not_found() -> StatusCode {
    StatusCode::NOT_FOUND
}

pub fn _touch() -> impl IntoResponse {
    StatusCode::NO_CONTENT
}
