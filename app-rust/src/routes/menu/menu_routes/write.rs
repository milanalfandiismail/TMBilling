use crate::middleware::auth::{admin_only, Kasir};
use crate::services::menu::menu_service;
use crate::utils::http;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::json;

use super::common::{alasan, gagal, St};

pub async fn create(State(state): St, kasir: Kasir, req: axum::extract::Request) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let (data, upload) = match http::payload(req, &state).await {
        Ok(v) => v,
        Err(e) => return gagal(400, e),
    };
    match menu_service::create(&state, &data, upload.as_ref(), &kasir.user.username).await {
        Ok(menu) => http::json(
            201,
            json!({
                "success": true,
                "data": menu.to_json(),
                "message": format!("Menu '{}' berhasil dibuat!", menu.nama),
            }),
        ),
        Err(e) => alasan(e),
    }
}

pub async fn update(
    State(state): St,
    kasir: Kasir,
    Path(id): Path<i64>,
    req: axum::extract::Request,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let (data, upload) = match http::payload(req, &state).await {
        Ok(v) => v,
        Err(e) => return gagal(400, e),
    };
    match menu_service::update(&state, id, &data, upload.as_ref(), &kasir.user.username).await {
        Ok(menu) => http::json(
            200,
            json!({"success": true, "data": menu.to_json(), "message": "Menu berhasil diperbarui!"}),
        ),
        Err(e) => alasan(e),
    }
}

pub async fn hapus(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match menu_service::archive(&state, id, &kasir.user.username).await {
        Ok(nama) => http::json(
            200,
            json!({"success": true, "message": format!("Menu '{nama}' berhasil dipindahkan ke arsip!")}),
        ),
        Err(e) => alasan(e),
    }
}

pub async fn restore(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match menu_service::restore(&state, id, &kasir.user.username).await {
        Ok(menu) => http::json(
            200,
            json!({
                "success": true,
                "data": menu.to_json(),
                "message": format!("Menu '{}' berhasil dipulihkan dari arsip!", menu.nama),
            }),
        ),
        Err(e) => alasan(e),
    }
}

pub async fn permanent(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match menu_service::hard_delete(&state, id, &kasir.user.username).await {
        Ok((nama, total)) => http::json(
            200,
            json!({
                "success": true,
                "message": format!("Menu '{nama}' dan {total} transaksi terkait berhasil dihapus permanen!"),
                "transaksi_dihapus": total,
            }),
        ),
        Err(e) => gagal(404, e),
    }
}
