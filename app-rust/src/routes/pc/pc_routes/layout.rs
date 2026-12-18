use super::common::{pesan, St};
use crate::middleware::auth::{admin_only, Kasir};
use crate::services::pc::pc_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::{json, Value};

pub async fn position(
    State(state): St,
    kasir: Kasir,
    Path(id): Path<i64>,
    body: Bytes,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data: Value = http::parse_json(&body);
    match pc_service::update_position(&state, id, &data).await {
        Ok(pc) => http::json(
            200,
            json!({"success": true, "pc": pc_service::json_pc(&state, &pc, None).await}),
        ),
        Err(e) => pesan(e),
    }
}

pub async fn batch(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data: Value = http::parse_json(&body);
    match pc_service::create_batch(&state, &data, &kasir.user.username).await {
        Ok(added) => http::json(
            201,
            json!({"success": true, "added": added.len(), "errors": []}),
        ),
        Err(e) => pesan(e),
    }
}
