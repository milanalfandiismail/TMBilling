use axum::body::Bytes;
use axum::extract::{Path, Query, State};
use axum::response::Response;
use serde_json::{json, Value};
use std::collections::HashMap;

use super::common::{gagal, St};
use crate::middleware::auth::{admin_only, shift_required, Kasir};
use crate::services::member::member_service;
use crate::utils::http;

pub async fn list(
    State(state): St,
    _kasir: Kasir,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    let page = q
        .get("page")
        .and_then(|v| v.parse::<i64>().ok())
        .unwrap_or(1)
        .max(1);
    let per_page = q
        .get("per_page")
        .and_then(|v| v.parse::<i64>().ok())
        .unwrap_or(5)
        .clamp(1, 100);
    let sort_by = q.get("sort_by").map(String::as_str).unwrap_or("grup_id");
    let order = q.get("order").map(String::as_str).unwrap_or("asc");
    let include_arsip = q.get("include_arsip").map(|v| v == "1").unwrap_or(false);
    match member_service::list(
        &state,
        member_service::ListQuery {
            q: q.get("q").map(String::as_str),
            grup: q.get("grup_id").map(String::as_str),
            page,
            per_page,
            sort_by,
            order,
            include_arsip,
        },
    )
    .await
    {
        Ok(data) => http::json(200, data),
        Err(e) => gagal(400, e),
    }
}

pub async fn detail(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }
    match member_service::detail(&state, id).await {
        Ok(Some(member)) => http::json(200, json!({"member": member})),
        Ok(None) => gagal(404, "Member tidak ditemukan"),
        Err(e) => gagal(500, e),
    }
}

pub async fn create(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }
    let data: Value = http::parse_json(&body);
    match member_service::create(&state, &data, &kasir.user.username).await {
        Ok(info) => http::json(
            201,
            json!({
                "success": true,
                "message": format!("Member '{}' berhasil ditambahkan", info["username"].as_str().unwrap_or("")),
            }),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn update(State(state): St, kasir: Kasir, Path(id): Path<i64>, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }
    let data: Value = http::parse_json(&body);
    match member_service::update(&state, id, &data, &kasir.user.username).await {
        Ok(info) => http::json(
            200,
            json!({
                "success": true,
                "message": format!("Member '{}' berhasil diupdate", info["username"].as_str().unwrap_or("")),
                "member": info["member"],
            }),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn archive(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match member_service::archive(&state, id, &kasir.user.username).await {
        Ok(Some(_)) => http::json(
            200,
            json!({"success": true, "message": "Member berhasil diarsipkan"}),
        ),
        Ok(None) => gagal(404, "Member tidak ditemukan"),
        Err(e) => gagal(400, e),
    }
}

pub async fn restore(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match member_service::restore(&state, id, &kasir.user.username).await {
        Ok(Some(_)) => http::json(
            200,
            json!({"success": true, "message": "Member berhasil dipulihkan"}),
        ),
        Ok(None) => gagal(404, "Member tidak ditemukan"),
        Err(e) => gagal(400, e),
    }
}

pub async fn hapus(State(state): St, kasir: Kasir, Path(id): Path<i64>, body: Bytes) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let Some(member) = member_service::detail(&state, id).await.ok().flatten() else {
        return gagal(404, "Member tidak ditemukan");
    };
    let username = member["username"].as_str().unwrap_or("").to_string();
    let data: Value = http::parse_json(&body);
    let konfirmasi = data
        .get("confirm")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_lowercase();
    if konfirmasi != username.to_lowercase() {
        return gagal(400, "Ketik username member untuk konfirmasi hapus permanen");
    }
    match member_service::delete(&state, id, &kasir.user.username).await {
        Ok(Some(_)) => http::json(
            200,
            json!({"success": true, "message": "Member berhasil dihapus"}),
        ),
        Ok(None) => gagal(404, "Member tidak ditemukan"),
        Err(e) => gagal(400, e),
    }
}
