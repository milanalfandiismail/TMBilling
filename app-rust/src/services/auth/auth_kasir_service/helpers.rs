use crate::middleware::whitelist::client_ip;
use axum::http::HeaderMap;
use std::net::SocketAddr;

/// IP klien untuk throttle, memakai aturan header proxy yang sama dengan whitelist.
pub fn request_ip(headers: &HeaderMap, peer: SocketAddr) -> String {
    client_ip(headers, Some(peer))
}

pub fn user_agent(headers: &HeaderMap) -> String {
    headers
        .get(axum::http::header::USER_AGENT)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_string()
}
