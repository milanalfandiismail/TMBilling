//! Token HMAC dan pembacaan sesi cookie `tm_member`.

use axum::http::HeaderMap;
use base64::Engine;
use hmac::{Hmac, Mac};
use sha2::Sha256;

use crate::state::AppState;
use crate::utils::http;

type HmacSha256 = Hmac<Sha256>;

pub(super) fn token(st: &AppState, member_id: i64) -> String {
    let isi = format!("member:{member_id}");
    let mut mac = HmacSha256::new_from_slice(st.cfg.secret_key.as_bytes()).expect("hmac");
    mac.update(isi.as_bytes());
    let tag = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());
    let badan = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(isi.as_bytes());
    format!("{badan}.{tag}")
}

fn baca(st: &AppState, nilai: &str) -> Option<i64> {
    let (badan, tag) = nilai.split_once('.')?;
    let isi = base64::engine::general_purpose::URL_SAFE_NO_PAD
        .decode(badan)
        .ok()?;
    let isi = String::from_utf8(isi).ok()?;
    let mut mac = HmacSha256::new_from_slice(st.cfg.secret_key.as_bytes()).ok()?;
    mac.update(isi.as_bytes());
    let tag_bytes = base64::engine::general_purpose::URL_SAFE_NO_PAD
        .decode(tag)
        .ok()?;
    if mac.verify_slice(&tag_bytes).is_err() {
        return None;
    }
    isi.strip_prefix("member:")?.parse().ok()
}

pub(crate) fn sesi(st: &AppState, headers: &HeaderMap) -> Option<i64> {
    http::cookie(headers, "tm_member").and_then(|c| baca(st, &c))
}

pub(super) fn ip_of(headers: &HeaderMap) -> String {
    headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(',').next())
        .map(|v| v.trim().to_string())
        .unwrap_or_else(|| "0.0.0.0".to_string())
}
