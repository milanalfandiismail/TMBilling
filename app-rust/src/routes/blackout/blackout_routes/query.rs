use super::common::{angka, gagal, St};
use crate::middleware::auth::{shift_required, Kasir};
use crate::services::blackout::blackout_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::{Query, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;
use std::collections::HashMap;

pub async fn deteksi(State(state): St, kasir: Kasir, headers: HeaderMap, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    let threshold = angka(&v, "threshold_menit");
    if let Some(nilai) = threshold {
        if !(1..=1440).contains(&nilai) {
            return gagal(400, "Threshold blackout harus antara 1 sampai 1.440".into());
        }
    }
    match blackout_service::deteksi(&state, threshold).await {
        Ok(total) => http::json(
            200,
            json!({
                "success": true,
                "total": total,
                "message": if total > 0 {
                    format!("{total} sesi terdeteksi blackout")
                } else {
                    "Tidak ada sesi terdeteksi".to_string()
                },
                "operator": kasir.user.username,
            }),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn list(
    State(state): St,
    _kasir: Kasir,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    match blackout_service::audit_list(&state, q.get("date").map(String::as_str)).await {
        Ok(v) => http::json(200, v),
        Err(e) => gagal(400, e),
    }
}

pub async fn dates(State(state): St, _kasir: Kasir) -> Response {
    let daftar = blackout_service::audit_dates(&state).await;
    http::json(200, json!({"dates": daftar}))
}
