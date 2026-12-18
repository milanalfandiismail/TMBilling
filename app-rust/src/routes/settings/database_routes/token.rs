//! Token uninstall client.

use crate::middleware::auth::{admin_only, Kasir};
use crate::routes::client::client_routes::{kunci_sama, peer_ip};
use crate::services::settings::settings_service as settings;
use crate::state::AppState;
use crate::utils::http;
use axum::{body::Bytes, extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

pub async fn uninstall_token_client(
    State(st): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
    connect: axum::extract::ConnectInfo<std::net::SocketAddr>,
) -> Response {
    let kunci = headers
        .get("x-client-key")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    if !kunci_sama(kunci, &settings::client_api_key(&st).await) {
        return http::err(
            401,
            "Akses ditolak. API Key tidak valid atau belum dikonfigurasi",
        );
    }
    let ip = peer_ip(&headers, connect.0);
    match crate::repositories::pc::find_by_ip(&st.pool, &ip).await {
        Ok(Some(_)) => http::json(
            200,
            json!({"success": true, "uninstall_token": settings::get_or_create_uninstall_token(&st).await}),
        ),
        _ => http::json(403, json!({"error": "Perangkat tidak terdaftar"})),
    }
}

pub async fn put_uninstall_token(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    body: Bytes,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = http::parse_json(&body);
    let Some(value) = data.get("value").and_then(|v| v.as_str()) else {
        return http::err(400, "Nilai 'value' wajib diisi");
    };
    let value = value.trim().to_string();
    if value.len() < 4 || value.len() > 128 {
        return http::err(400, "Token harus 4 - 128 karakter");
    }
    if let Err(e) = settings::set(&st, "uninstall_token", &value).await {
        return http::json(500, json!({"error": e.to_string()}));
    }
    http::json(
        200,
        json!({"success": true, "value": value, "message": "Token uninstall client disimpan"}),
    )
}
