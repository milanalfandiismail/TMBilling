use super::common::{pesan, St};
use crate::middleware::auth::{admin_only, Kasir};
use crate::services::game::game_service;
use crate::utils::http;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::json;

pub async fn kategori_list(State(state): St, _kasir: Kasir) -> Response {
    match game_service::kategori_all(&state).await {
        Ok(rows) => http::json(
            200,
            json!({"success": true, "data": rows.iter().map(|k| k.to_json()).collect::<Vec<_>>()}),
        ),
        Err(e) => http::err(500, e),
    }
}

pub async fn kategori_create(State(state): St, kasir: Kasir, body: axum::body::Bytes) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    match game_service::kategori_create(&state, &data).await {
        Ok(k) => http::json(
            201,
            json!({
                "success": true,
                "message": format!("Kategori '{}' berhasil ditambahkan", k.nama),
                "data": k.to_json(),
            }),
        ),
        Err(e) => pesan(e),
    }
}

pub async fn kategori_hapus(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match game_service::kategori_delete(&state, id).await {
        Ok(()) => http::json(
            200,
            json!({"success": true, "message": "Kategori berhasil dihapus"}),
        ),
        Err(e) => pesan(e),
    }
}
