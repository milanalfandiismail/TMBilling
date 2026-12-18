use axum::body::Bytes;
use axum::extract::{ConnectInfo, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;
use std::net::SocketAddr;

use crate::services::client::client_service;
use crate::utils::http;

use super::auth::{gerbang, peer_ip};
use super::helper::{ip_client, mac_of, St};

pub async fn identify(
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
        Err(e) => return http::json(400, json!({"valid": false, "error": e})),
    };
    match client_service::identify(&state, &ip, &mac_of(&data)).await {
        Ok(v) => http::json(200, v),
        Err(e) => http::json(400, json!({"valid": false, "error": e})),
    }
}

pub async fn status(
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
        Err(e) => return http::json(400, json!({"error": e})),
    };
    let role = data.get("role").and_then(|v| v.as_str());
    match client_service::status(&state, &ip, &mac_of(&data), role).await {
        Ok(v) => http::json(200, v),
        Err(e) => http::json(400, json!({"error": e})),
    }
}

pub async fn selesai(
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
        Err(e) => return http::json(400, json!({"error": e})),
    };
    match client_service::selesai(&state, &ip, &mac_of(&data)).await {
        Ok(v) => http::json(200, v),
        Err(e) => http::json(400, json!({"error": e})),
    }
}
