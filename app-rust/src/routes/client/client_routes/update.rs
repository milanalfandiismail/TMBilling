use axum::extract::{ConnectInfo, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;
use std::net::SocketAddr;

use crate::utils::http;

use super::auth::{gerbang, peer_ip};
use super::helper::St;

/// Kirim biner klien terbaru. Admin menaruh `TMBilling.exe` di `<root>/client-update/`.
pub async fn update_exe(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
) -> Response {
    let peer = peer_ip(&headers, peer);
    if let Err(res) = gerbang(&state, &headers, &peer).await {
        return res;
    }
    let paket = state.cfg.root.join("client-update").join("TMBilling.exe");
    match tokio::fs::read(&paket).await {
        Ok(bytes) => {
            let mut res = Response::new(axum::body::Body::from(bytes));
            res.headers_mut().insert(
                axum::http::header::CONTENT_TYPE,
                axum::http::HeaderValue::from_static("application/octet-stream"),
            );
            res
        }
        Err(_) => http::json(404, json!({"error": "paket update belum tersedia"})),
    }
}
