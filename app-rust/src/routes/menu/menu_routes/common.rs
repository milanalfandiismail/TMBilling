use crate::state::AppState;
use crate::utils::http;
use axum::extract::State;
use axum::response::Response;
use serde_json::json;
use std::sync::Arc;

pub(super) type St = State<Arc<AppState>>;

pub(super) fn gagal(status: u16, pesan: impl Into<String>) -> Response {
    http::json(status, json!({"success": false, "error": pesan.into()}))
}

pub(super) fn alasan(e: String) -> Response {
    // Service mengembalikan pesan domain; semua kegagalan validasi = 400 seperti `ValueError` Python.
    gagal(400, e)
}
