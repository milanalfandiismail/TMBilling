use crate::state::AppState;
use crate::utils::http;
use axum::extract::State;
use axum::response::Response;
use serde_json::{json, Value};
use std::sync::Arc;

pub(super) type St = State<Arc<AppState>>;

pub(super) fn angka(v: &Value, key: &str) -> Option<i64> {
    v.get(key).and_then(|x| {
        x.as_i64()
            .or_else(|| x.as_str().and_then(|s| s.trim().parse::<i64>().ok()))
    })
}

pub(super) fn teks<'a>(v: &'a Value, key: &str) -> Option<&'a str> {
    v.get(key).and_then(Value::as_str)
}

pub(super) fn gagal(status: u16, msg: String) -> Response {
    http::json(status, json!({"success": false, "error": msg}))
}
