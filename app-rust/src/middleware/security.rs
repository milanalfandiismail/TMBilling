//! Header keamanan respons: CSP (report-only/enforce), nosniff, referrer policy, frame guard.

use axum::extract::Request;
use axum::http::{header, HeaderMap, HeaderName, HeaderValue};
use axum::middleware::Next;
use axum::response::Response;
use std::sync::OnceLock;

/// Kebijakan dasar untuk respons non-HTML (tanpa nonce, tanpa script inline).
pub const CSP: &str = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-src 'self' https://www.google.com https://maps.googleapis.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; report-uri /api/v1/csp-report; report-to csp";

const CSP_REPORT_ONLY: header::HeaderName =
    header::HeaderName::from_static("content-security-policy-report-only");

const CSP_ENFORCE: header::HeaderName = header::HeaderName::from_static("content-security-policy");

/// Mode enforce hanya aktif bila env CSP_MODE=enforce; default report-only.
pub fn enforce() -> bool {
    static MODE: OnceLock<bool> = OnceLock::new();
    *MODE.get_or_init(|| {
        std::env::var("CSP_MODE")
            .map(|v| v.eq_ignore_ascii_case("enforce"))
            .unwrap_or(false)
    })
}

/// Nonce acak 16 byte (base64url tanpa padding) untuk satu request HTML.
pub fn nonce() -> String {
    use base64::Engine;
    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(rand::random::<[u8; 16]>())
}

/// URI laporan pelanggaran CSP; bisa diubah lewat env `CSP_REPORT_URI`.
fn report_uri() -> &'static str {
    static URI: OnceLock<String> = OnceLock::new();
    URI.get_or_init(|| {
        std::env::var("CSP_REPORT_URI")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .unwrap_or_else(|| "/api/v1/csp-report".to_string())
    })
}

fn kebijakan(nonce: &str) -> String {
    format!(
        "default-src 'self'; script-src 'self' 'nonce-{nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-src 'self' https://www.google.com https://maps.googleapis.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; report-uri {}; report-to csp",
        report_uri()
    )
}

/// Pasang header CSP ber-nonce pada respons halaman; overwrite header default middleware.
pub fn pasang_csp(h: &mut HeaderMap, nonce: &str) {
    let nama = if enforce() { CSP_ENFORCE } else { CSP_REPORT_ONLY };
    if let Ok(v) = HeaderValue::from_str(&kebijakan(nonce)) {
        h.insert(nama, v);
    }
}

pub async fn headers(req: Request, next: Next) -> Response {
    let mut res = next.run(req).await;
    let h = res.headers_mut();
    // Saat enforce aktif, halaman sudah memasang header nonce; jangan tambah report-only statis yang memicu laporan palsu.
    if !enforce() {
        h.entry(CSP_REPORT_ONLY)
            .or_insert_with(|| HeaderValue::from_static(CSP));
    }
    if let Ok(v) = HeaderValue::from_str(&format!("csp=\"{}\"", report_uri())) {
        h.entry(HeaderName::from_static("reporting-endpoints"))
            .or_insert(v);
    }
    h.entry(header::X_CONTENT_TYPE_OPTIONS)
        .or_insert(HeaderValue::from_static("nosniff"));
    h.entry(header::REFERRER_POLICY)
        .or_insert(HeaderValue::from_static("no-referrer"));
    h.entry(header::X_FRAME_OPTIONS)
        .or_insert(HeaderValue::from_static("SAMEORIGIN"));
    res
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nonce_unik_dan_header_memuat_nonce() {
        let a = nonce();
        let b = nonce();
        assert_ne!(a, b);
        assert_eq!(a.len(), 22);
        let k = kebijakan(&a);
        assert!(k.contains(&format!("'nonce-{a}'")));
        assert!(k.contains("report-uri /api/v1/csp-report"));
        assert!(k.contains("frame-src 'self' https://www.google.com https://maps.googleapis.com"));
        let mut h = HeaderMap::new();
        pasang_csp(&mut h, &a);
        let nama = if enforce() { CSP_ENFORCE } else { CSP_REPORT_ONLY };
        assert!(h.get(nama).unwrap().to_str().unwrap().contains(&a));
    }
}