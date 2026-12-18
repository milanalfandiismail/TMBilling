use crate::middleware::auth::{admin_only, Kasir};
use crate::services::backup::backup_service as svc;
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

pub async fn trigger(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    match svc::start_manual(st) {
        Ok(status) => http::json(
            202,
            json!({"success": true, "message": status["message"], "job": status}),
        ),
        Err((code, pesan)) => http::json(code, json!({"success": false, "error": pesan})),
    }
}

pub async fn status(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    http::json(200, svc::status(&st))
}

pub async fn list(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    http::json(200, json!({"success": true, "backups": svc::list(&st)}))
}
