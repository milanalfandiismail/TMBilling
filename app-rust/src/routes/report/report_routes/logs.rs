use axum::extract::{Query, State};
use axum::http::{header, StatusCode};
use axum::response::{IntoResponse, Response};
use serde_json::json;
use std::sync::Arc;

use super::params::{ClearBody, LogQuery};
use crate::middleware::auth::{self, Kasir};
use crate::services::report::log_audit;
use crate::state::AppState;
use crate::utils::http;

type St = State<Arc<AppState>>;

pub async fn get_logs(State(st): St, kasir: Kasir, Query(q): Query<LogQuery>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let limit = q.limit.unwrap_or(500).clamp(1, 5000);
    http::json(
        200,
        log_audit::logs(
            &st,
            limit,
            q.filter.as_deref().unwrap_or(""),
            q.kategori.as_deref().unwrap_or(""),
        ),
    )
}

pub async fn clear_logs(
    State(st): St,
    kasir: Kasir,
    body: Option<axum::Json<ClearBody>>,
) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let archive = body.and_then(|b| b.0.archive).unwrap_or(true);
    let hasil = log_audit::clear(&st, &kasir.user.username, archive);
    let total = hasil
        .get("total_dibersihkan")
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    http::json(
        200,
        json!({
            "success": true,
            "message": format!("Log berhasil dibersihkan ({total} baris)"),
            "data": hasil,
        }),
    )
}

pub async fn export_logs(State(st): St, kasir: Kasir, Query(q): Query<LogQuery>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let (teks, cap) = log_audit::export(&st, q.filter.as_deref().unwrap_or("")).await;
    (
        StatusCode::OK,
        [
            (
                header::CONTENT_TYPE,
                "text/plain; charset=utf-8".to_string(),
            ),
            (
                header::CONTENT_DISPOSITION,
                format!("attachment;filename=warnet_log_{cap}.txt"),
            ),
        ],
        teks,
    )
        .into_response()
}

pub async fn blackout_log(State(st): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let blackout = log_audit::logs(&st, 200, "BLACKOUT", "");
    let restart = log_audit::logs(&st, 10, "SERVER_RESTART", "");
    http::json(
        200,
        json!({
            "blackout_logs": blackout.get("logs").cloned().unwrap_or_else(|| json!([])),
            "restart_logs": restart.get("logs").cloned().unwrap_or_else(|| json!([])),
        }),
    )
}
