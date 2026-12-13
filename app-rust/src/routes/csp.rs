//! Endpoint laporan pelanggaran CSP: dicatat sebagai warning, tanpa menyimpan payload.

use axum::body::Bytes;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde_json::json;
use std::collections::VecDeque;
use std::sync::{Mutex, OnceLock};

use crate::middleware::auth::{admin_only, Kasir};

const MAKS_BYTE: usize = 8 * 1024;
const MAKS_LOG: usize = 1024;
const MAKS_ITEM: usize = 50;

static LOG: OnceLock<Mutex<VecDeque<String>>> = OnceLock::new();

fn log() -> &'static Mutex<VecDeque<String>> {
    LOG.get_or_init(|| Mutex::new(VecDeque::new()))
}

pub async fn report(body: Bytes) -> StatusCode {
    if body.len() > MAKS_BYTE {
        return StatusCode::PAYLOAD_TOO_LARGE;
    }
    let teks = String::from_utf8_lossy(&body);
    let potong: String = teks.chars().take(MAKS_LOG).collect();
    tracing::warn!(target: "csp", "pelanggaran CSP: {potong}");
    if let Ok(mut daftar) = log().lock() {
        daftar.push_front(potong);
        while daftar.len() > MAKS_ITEM {
            daftar.pop_back();
        }
    }
    StatusCode::NO_CONTENT
}

pub async fn ringkasan(sesi: Kasir) -> Response {
    if let Err(res) = admin_only(&sesi) {
        return res;
    }
    let items: Vec<String> = match log().lock() {
        Ok(daftar) => daftar.iter().cloned().collect(),
        Err(_) => Vec::new(),
    };
    let jumlah = items.len();
    (
        StatusCode::OK,
        Json(json!({ "success": true, "data": { "count": jumlah, "items": items } })),
    )
        .into_response()
}
