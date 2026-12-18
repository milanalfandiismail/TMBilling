use axum::body::Bytes;
use axum::extract::{ConnectInfo, State};
use axum::http::HeaderMap;
use axum::response::Response;
use std::net::SocketAddr;

use crate::services::client::client_service;
use crate::utils::http;

use super::auth::{gerbang, peer_ip};
use super::helper::{ip_client, mac_of, salah, St};

pub async fn admin_login(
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
    let username = data
        .get("username")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim();
    let password = data.get("password").and_then(|v| v.as_str()).unwrap_or("");
    let agent = headers
        .get("user-agent")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    match client_service::admin_login(
        &state,
        &ip,
        &mac_of(&data),
        username,
        password,
        &peer,
        agent,
    )
    .await
    {
        Ok(v) => http::json(200, v),
        Err(e) if e.starts_with("Terlalu banyak") => salah(429, e),
        Err(e) => salah(400, e),
    }
}

pub async fn emergency_login(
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
    let username = data
        .get("username")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("SYSTEM");
    let token = data.get("token").and_then(|v| v.as_str());
    match client_service::emergency_login(&state, &ip, &mac_of(&data), username, token, &peer).await
    {
        Ok(v) => http::json(200, v),
        Err(e) if e.starts_with("TOKEN:") => salah(403, e.trim_start_matches("TOKEN:")),
        Err(e) => salah(400, e),
    }
}
