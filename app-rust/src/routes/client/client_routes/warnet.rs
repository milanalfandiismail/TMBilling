use axum::extract::{ConnectInfo, State};
use axum::http::HeaderMap;
use axum::response::Response;
use std::net::SocketAddr;

use crate::services::client::client_service;
use crate::utils::http;

use super::auth::{gerbang, peer_ip};
use super::helper::St;

pub async fn warnet(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
) -> Response {
    let peer = peer_ip(&headers, peer);
    if let Err(res) = gerbang(&state, &headers, &peer).await {
        return res;
    }
    let host = headers
        .get("host")
        .and_then(|v| v.to_str().ok())
        .map(|h| format!("http://{h}"))
        .unwrap_or_else(|| "http://127.0.0.1:7015".to_string());
    http::json(200, client_service::warnet_config(&state, &host).await)
}
