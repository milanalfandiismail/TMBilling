//! Helper bersama route monitor.

use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Response;
use serde_json::{json, Value};
use std::sync::Arc;

use crate::repositories::sesi as sesi_repo;
use crate::state::AppState;
use crate::utils::http;

pub(super) type St = State<Arc<AppState>>;

pub(super) fn gagal(status: u16, msg: impl Into<String>) -> Response {
    http::json(status, json!({"success": false, "error": msg.into()}))
}

pub(super) async fn sesi_system(state: &Arc<AppState>, pc_id: i64, is_admin_mode: bool) -> bool {
    if !is_admin_mode {
        return false;
    }
    match sesi_repo::get_aktif_by_pc(&state.pool, pc_id).await {
        Ok(Some(s)) => {
            s.nama_guest
                .clone()
                .unwrap_or_default()
                .trim()
                .to_uppercase()
                == "SYSTEM"
        }
        _ => false,
    }
}

/// Dipakai test: memastikan hanya method tertentu yang terdaftar.
pub const _METHODS: [&str; 2] = ["GET", "POST"];

#[allow(dead_code)]
pub(super) fn _status(_: StatusCode, _: Value) {}
