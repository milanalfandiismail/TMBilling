use crate::middleware::auth::{shift_required, Kasir};
use crate::services::menu::menu_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::State;
use axum::response::Response;
use serde_json::{json, Value};

use super::common::{alasan, gagal, St};

pub async fn checkout(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let data: Value = http::parse_json(&body);
    if data.as_object().map(|o| o.is_empty()).unwrap_or(true) {
        return gagal(400, "Payload JSON kosong");
    }
    match menu_service::checkout(&state, &data, &kasir.user).await {
        Ok(hasil) => http::json(
            200,
            json!({"success": true, "data": hasil, "message": "Transaksi F&B berhasil diproses!"}),
        ),
        Err(e) => alasan(e),
    }
}
