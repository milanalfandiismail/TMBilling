//! Status, gambar, dan daftar screenshot.

use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use serde_json::{json, Value};

use super::common::{gagal, St};
use crate::middleware::auth::{self, Kasir};
use crate::repositories::pc as pc_repo;
use crate::services::monitor::screenshot;
use crate::utils::http;

pub async fn screenshot_status(State(state): St, kasir: Kasir, Path(pc_id): Path<i64>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    let info = screenshot::status(&state, pc.id, &pc.kode).await;
    let now_ms = chrono::Utc::now().timestamp_millis();
    let pending = state.screenshot_requests.deadline(pc.id, now_ms);
    http::json(200, screenshot::status_json(pc.id, info.as_ref(), pending))
}

pub async fn screenshot_image(State(state): St, kasir: Kasir, Path(pc_id): Path<i64>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    let path = screenshot::folder(&state).join(screenshot::filename(&pc.kode));
    match tokio::fs::read(&path).await {
        Ok(bytes) => {
            let mut res = (StatusCode::OK, axum::body::Body::from(bytes)).into_response();
            res.headers_mut().insert(
                axum::http::header::CONTENT_TYPE,
                axum::http::HeaderValue::from_static("image/png"),
            );
            res
        }
        Err(_) => gagal(404, "Screenshot tidak tersedia"),
    }
}

pub async fn screenshot_all(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let pcs = match pc_repo::get_all(&state.pool, true, None, None).await {
        Ok(pcs) => pcs,
        Err(e) => return gagal(500, e.to_string()),
    };
    let mut out: Vec<Value> = Vec::new();
    for pc in pcs {
        let info = screenshot::status(&state, pc.id, &pc.kode).await;
        out.push(match info {
            Some(s) => json!({
                "pc_id": pc.id,
                "pc_kode": pc.kode,
                "pc_grup_id": pc.grup_id.unwrap_or(0),
                "pc_grup_nama": pc.grup_nama.clone().unwrap_or_else(|| "Unknown".into()),
                "screenshot_url": format!("/api/v1/kasir/monitor/screenshot/image/{}", pc.id),
                "screenshot_time": s.full,
                "screenshot_time_display": s.display,
                "mtime": s.mtime,
            }),
            None => json!({
                "pc_id": pc.id,
                "pc_kode": pc.kode,
                "pc_grup_id": pc.grup_id.unwrap_or(0),
                "pc_grup_nama": pc.grup_nama.clone().unwrap_or_else(|| "Unknown".into()),
                "screenshot_url": Value::Null,
                "screenshot_time": Value::Null,
                "screenshot_time_display": Value::Null,
                "mtime": 0,
            }),
        });
    }
    http::json(200, json!({"success": true, "data": out}))
}
