use super::common::{gagal, St};
use crate::middleware::auth::{admin_only, shift_required, Kasir};
use crate::services::blackout::blackout_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::{json, Value};

pub async fn force_all(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    match blackout_service::force_all_and_detect(&state, &kasir.user.username).await {
        Ok((tutup, deteksi)) => http::json(
            200,
            json!({
                "success": true,
                "total_tutup": tutup,
                "total_deteksi": deteksi,
                "message": format!("{tutup} sesi ditutup, {deteksi} sesi masuk blackout"),
            }),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn clear(State(state): St, kasir: Kasir, headers: HeaderMap, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    if let Err(resp) = admin_only(&kasir) {
        return resp;
    }
    let v = http::parse_body(&headers, body).await;
    let date = v.get("date").and_then(Value::as_str);
    match blackout_service::clear_resolved(&state, date, &kasir.user.username).await {
        Ok((tanggal, jumlah)) => http::json(
            200,
            json!({
                "success": true,
                "message": format!("{jumlah} record audit pada {tanggal} telah dihapus"),
            }),
        ),
        Err(e) => gagal(400, e),
    }
}
