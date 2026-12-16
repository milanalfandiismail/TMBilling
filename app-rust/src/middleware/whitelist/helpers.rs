use crate::middleware::auth::{self, SessionData};
use crate::state::AppState;
use axum::body::Body;
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use std::net::SocketAddr;

const SCOPED_PREFIXES: [&str; 2] = ["/kasir/", "/api/v1/kasir/"];

pub(super) fn in_scope(path: &str) -> bool {
    path == "/kasir" || SCOPED_PREFIXES.iter().any(|p| path.starts_with(p))
}

// Exact match saja: prefix `starts_with` membuka path lain yang kebetulan
// berawalan sama (mis. `/api/v1/kasir/auth/login-extra`) dari guard.
pub(super) fn exempt(path: &str) -> bool {
    matches!(
        path,
        "/kasir/login"
            | "/api/v1/kasir/auth/login"
            | "/api/v1/kasir/auth/check"
            | "/api/v1/kasir/auth/logout"
            | "/api/v1/kasir/settings/uninstall-token/client"
    )
}

/// IP client dari peer TCP; header proxy hanya dipakai bila peer loopback.
pub fn client_ip(headers: &HeaderMap, peer: Option<SocketAddr>) -> String {
    let peer_ip = peer.map(|p| p.ip());
    if matches!(peer_ip, Some(ip) if ip.is_loopback()) {
        if let Some(v) = headers
            .get("cf-connecting-ip")
            .and_then(|v| v.to_str().ok())
        {
            let v = v.trim();
            if !v.is_empty() {
                return v.to_string();
            }
        }
        if let Some(v) = headers.get("x-forwarded-for").and_then(|v| v.to_str().ok()) {
            if let Some(first) = v.split(',').next() {
                let first = first.trim();
                if !first.is_empty() {
                    return first.to_string();
                }
            }
        }
    }
    peer_ip
        .map(|ip| ip.to_string())
        .unwrap_or_else(|| "0.0.0.0".into())
}

pub(super) fn header_token(headers: &HeaderMap) -> Option<String> {
    headers
        .get("x-whitelist-token")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .map(str::to_string)
}

pub(super) fn same_token(a: &str, b: &str) -> bool {
    if a.len() != b.len() || a.is_empty() {
        return false;
    }
    a.bytes()
        .zip(b.bytes())
        .fold(0u8, |acc, (x, y)| acc | (x ^ y))
        == 0
}

pub(super) fn wants_json(path: &str, headers: &HeaderMap) -> bool {
    path.starts_with("/api/")
        || headers
            .get(header::ACCEPT)
            .and_then(|v| v.to_str().ok())
            .is_some_and(|v| v.contains("json"))
}

pub(super) fn redirect(to: &str, cookies: &[String]) -> Response {
    let mut res = (StatusCode::FOUND, Body::empty()).into_response();
    if let Ok(value) = HeaderValue::from_str(to) {
        res.headers_mut().insert(header::LOCATION, value);
    }
    for cookie in cookies {
        if let Ok(value) = cookie.parse() {
            res.headers_mut().append(header::SET_COOKIE, value);
        }
    }
    res
}

pub(super) fn session_of(state: &AppState, headers: &HeaderMap) -> Option<SessionData> {
    crate::utils::http::cookie(headers, auth::COOKIE).and_then(|raw| auth::decode(&state.cfg, &raw))
}
