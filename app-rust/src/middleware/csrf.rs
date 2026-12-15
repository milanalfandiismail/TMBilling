//! Proteksi CSRF double-submit: cookie `csrf_token` harus sama dengan header
//! `X-CSRFToken` pada setiap request yang mengubah data.
//!
//! Klien agent memakai Bearer API key (tanpa cookie), jadi dilewati.

use crate::state::AppState;
use axum::extract::{Request, State};
use axum::http::{header, HeaderMap, Method};
use axum::middleware::Next;
use axum::response::Response;
use rand::Rng;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

static SECURE: AtomicBool = AtomicBool::new(false);

pub fn set_secure(v: bool) {
    SECURE.store(v, Ordering::Relaxed);
}

pub const COOKIE: &str = "csrf_token";
pub const HEADER: &str = "x-csrftoken";

pub fn new_token() -> String {
    let mut rng = rand::rng();
    (0..32)
        .map(|_| format!("{:x}", rng.random_range(0..16)))
        .collect()
}

pub fn cookie_header(token: &str) -> String {
    // Umur sama dengan sesi: cookie sesi-browser hilang lebih cepat dari login.
    let secure = if SECURE.load(Ordering::Relaxed) { "; Secure" } else { "" };
    format!(
        "{COOKIE}={token}; Path=/; SameSite=Strict{secure}; Max-Age={}",
        crate::middleware::auth::SESSION_TTL_SECONDS
    )
}

/// Token untuk meta + Set-Cookie bila request belum membawa cookie CSRF.
pub fn ensure_cookie(headers: &HeaderMap) -> (String, Option<String>) {
    match crate::utils::http::cookie(headers, COOKIE).filter(|t| !t.is_empty()) {
        Some(token) => (token, None),
        None => {
            let token = new_token();
            (token.clone(), Some(cookie_header(&token)))
        }
    }
}

fn same(a: &str, b: &str) -> bool {
    a.len() == b.len()
        && a.bytes()
            .zip(b.bytes())
            .fold(0u8, |acc, (x, y)| acc | (x ^ y))
            == 0
}

pub async fn guard(State(_state): State<Arc<AppState>>, req: Request, next: Next) -> Response {
    let method = req.method().clone();
    if matches!(method, Method::GET | Method::HEAD | Method::OPTIONS) {
        return next.run(req).await;
    }
    let sent = req
        .headers()
        .get(HEADER)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    // Cookie bisa dobel (path berbeda, mis. sisa sesi Flask): terima salah satu yang cocok.
    let cocok = !sent.is_empty()
        && req
            .headers()
            .get(header::COOKIE)
            .and_then(|v| v.to_str().ok())
            .map(|raw| {
                raw.split(';')
                    .filter_map(|p| p.trim().split_once('='))
                    .any(|(k, v)| k == COOKIE && same(v, sent))
            })
            .unwrap_or(false);
    if !cocok {
        return crate::utils::http::err(400, "CSRF token tidak valid atau hilang");
    }
    next.run(req).await
}
