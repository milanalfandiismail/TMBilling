//! Backup manual dan unduh snapshot database.

use crate::middleware::auth::{admin_only, Kasir};
use crate::services::backup::backup_service as svc;
use crate::state::AppState;
use crate::utils::http;
use axum::{
    body::Body,
    extract::State,
    http::{header, HeaderValue, StatusCode},
    response::Response,
};
use serde_json::json;
use std::sync::Arc;

pub async fn manual_backup(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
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

pub async fn download_db(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let tmp = st
        .cfg
        .root
        .join("instance")
        .join(format!("download_snapshot_{stamp}.db"));
    {
        let _guard = st.write().await;
        if let Err(e) = svc::snapshot(&st.pool, &tmp).await {
            return http::json(500, json!({"error": e.to_string()}));
        }
    }
    let bytes = tokio::fs::read(&tmp).await.unwrap_or_default();
    let _ = tokio::fs::remove_file(&tmp).await;
    let mut res = Response::new(Body::from(bytes));
    *res.status_mut() = StatusCode::OK;
    res.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/x-sqlite3"),
    );
    res.headers_mut().insert(
        header::CONTENT_DISPOSITION,
        HeaderValue::from_static("attachment; filename=\"warnet.db\""),
    );
    res
}
