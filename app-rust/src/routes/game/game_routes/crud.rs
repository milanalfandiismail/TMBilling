use super::common::{pesan, St};
use crate::middleware::auth::{admin_only, Kasir};
use crate::services::game::game_service;
use crate::utils::http;
use axum::extract::{Path, Query, Request, State};
use axum::response::Response;
use serde_json::json;
use std::collections::HashMap;

pub async fn list(
    State(state): St,
    _kasir: Kasir,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    let aktif_only = q.get("include_arsip").map(|v| v != "1").unwrap_or(true);
    let kategori = q.get("category").map(String::as_str);
    let tipe = q.get("tipe").map(String::as_str);
    let search = q
        .get("q")
        .map(String::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty());
    match game_service::get_all(&state, aktif_only, kategori, tipe, search, None, 0).await {
        Ok(rows) => http::json(
            200,
            json!({"success": true, "data": rows.iter().map(|g| g.to_json()).collect::<Vec<_>>()}),
        ),
        Err(e) => http::err(500, e),
    }
}

pub async fn create(State(state): St, kasir: Kasir, req: Request) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let payload = http::payload(req, &state).await;
    let (data, upload) = match payload {
        Ok(v) => v,
        Err(e) => return http::err(400, e),
    };
    match game_service::create(&state, &data, upload.as_ref(), &kasir.user.username).await {
        Ok(game) => {
            let label = if game.tipe() == "aplikasi" {
                "Aplikasi"
            } else {
                "Game"
            };
            http::json(
                201,
                json!({
                    "success": true,
                    "message": format!("{label} '{}' berhasil ditambahkan", game.nama),
                    "data": game.to_json(),
                }),
            )
        }
        Err(e) => pesan(e),
    }
}

pub async fn update(State(state): St, kasir: Kasir, Path(id): Path<i64>, req: Request) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let payload = http::payload(req, &state).await;
    let (data, upload) = match payload {
        Ok(v) => v,
        Err(e) => return http::err(400, e),
    };
    match game_service::update(&state, id, &data, upload.as_ref(), &kasir.user.username).await {
        Ok(game) => {
            let label = if game.tipe() == "aplikasi" {
                "Aplikasi"
            } else {
                "Game"
            };
            http::json(
                200,
                json!({
                    "success": true,
                    "message": format!("{label} '{}' berhasil diperbarui", game.nama),
                    "data": game.to_json(),
                }),
            )
        }
        Err(e) => pesan(e),
    }
}
