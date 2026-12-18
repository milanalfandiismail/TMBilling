use axum::extract::State;
use axum::response::Response;
use serde_json::json;
use std::sync::Arc;

use crate::state::AppState;
use crate::utils::http;

pub(super) type St = State<Arc<AppState>>;

pub(super) fn gagal(status: u16, msg: impl Into<String>) -> Response {
    http::json(status, json!({"success": false, "error": msg.into()}))
}
