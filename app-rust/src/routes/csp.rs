//! Endpoint laporan pelanggaran CSP: dicatat sebagai warning, tanpa menyimpan payload.

use axum::body::Bytes;
use axum::http::StatusCode;

const MAKS_BYTE: usize = 8 * 1024;
const MAKS_LOG: usize = 1024;

pub async fn report(body: Bytes) -> StatusCode {
    if body.len() > MAKS_BYTE {
        return StatusCode::PAYLOAD_TOO_LARGE;
    }
    let teks = String::from_utf8_lossy(&body);
    let potong: String = teks.chars().take(MAKS_LOG).collect();
    tracing::warn!(target: "csp", "pelanggaran CSP: {potong}");
    StatusCode::NO_CONTENT
}
