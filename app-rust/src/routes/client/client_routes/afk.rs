use axum::body::Bytes;
use axum::extract::{ConnectInfo, State};
use axum::http::HeaderMap;
use axum::response::Response;
use std::net::SocketAddr;

use crate::services::client::client_service;
use crate::utils::http;

use super::auth::{gerbang, peer_ip};
use super::helper::{ip_client, mac_of, salah, St};

pub async fn afk_lock(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let peer = peer_ip(&headers, peer);
    if let Err(res) = gerbang(&state, &headers, &peer).await {
        return res;
    }
    let data = http::parse_json(&body);
    let ip = match ip_client(&data, &peer) {
        Ok(v) => v,
        Err(e) => return salah(400, e),
    };
    let pin = data.get("pin").and_then(|v| v.as_str());
    match client_service::afk_lock(&state, &ip, &mac_of(&data), pin).await {
        Ok(v) => http::json(200, v),
        Err(e) => salah(400, e),
    }
}

pub async fn afk_unlock(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let peer = peer_ip(&headers, peer);
    if let Err(res) = gerbang(&state, &headers, &peer).await {
        return res;
    }
    let data = http::parse_json(&body);
    let ip = match ip_client(&data, &peer) {
        Ok(v) => v,
        Err(e) => return salah(400, e),
    };
    let credential = data
        .get("credential")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    match client_service::afk_unlock(&state, &ip, &mac_of(&data), credential).await {
        Ok(v) => http::json(200, v),
        Err(e) if e.starts_with("KREDENSIAL:") => salah(401, e.trim_start_matches("KREDENSIAL:")),
        Err(e) => salah(400, e),
    }
}
