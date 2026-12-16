use crate::middleware::auth::{shift_required, Kasir};
use crate::services::sesi::sesi_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::{json, Value};

use super::helpers::{angka, gagal, St};

pub async fn tutup(State(state): St, kasir: Kasir, Path(sesi_id): Path<i64>) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    match sesi_service::tutup(&state, sesi_id, &kasir.user.username).await {
        Ok(()) => http::json(
            200,
            json!({"success": true, "message": "Sesi berhasil ditutup"}),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn tutup_batch(
    State(state): St,
    kasir: Kasir,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    let sesi_ids: Vec<i64> = v
        .get("sesi_ids")
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_i64).collect())
        .unwrap_or_default();
    if sesi_ids.is_empty() {
        return gagal(
            400,
            "Daftar sesi (sesi_ids) harus berupa array non-kosong".into(),
        );
    }
    let mut closed = Vec::new();
    let mut errors = Vec::new();
    for id in sesi_ids {
        match sesi_service::tutup(&state, id, &kasir.user.username).await {
            Ok(()) => closed.push(id),
            Err(e) => errors.push(json!({"sesi_id": id, "error": e})),
        }
    }
    let total_success = closed.len();
    let total_failed = errors.len();
    http::json(
        200,
        json!({
            "success": total_failed == 0,
            "closed_ids": closed,
            "errors": errors,
            "total_success": total_success,
            "total_failed": total_failed,
        }),
    )
}

pub async fn detail(State(state): St, _kasir: Kasir, Path(sesi_id): Path<i64>) -> Response {
    match sesi_service::detail(&state, sesi_id).await {
        Ok(v) => http::json(200, v),
        Err(e) => http::err(404, e),
    }
}

pub async fn riwayat_paket(State(state): St, _kasir: Kasir, Path(sesi_id): Path<i64>) -> Response {
    match sesi_service::riwayat_paket(&state, sesi_id).await {
        Ok(v) => http::json(200, v),
        Err(e) => http::err(400, e),
    }
}

pub async fn refund_paket(
    State(state): St,
    kasir: Kasir,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    match sesi_service::refund_paket_guest(
        &state,
        angka(&v, "sesi_id").unwrap_or(0),
        angka(&v, "transaksi_id").unwrap_or(0),
        &kasir.user.username,
    )
    .await
    {
        Ok(hasil) => {
            let nama = hasil["nama_guest"].as_str().unwrap_or("Guest");
            let dikurangi = hasil["durasi_dikurangi"].as_i64().unwrap_or(0);
            http::json(
                200,
                json!({
                    "success": true,
                    "message": format!("Refund berhasil: -{dikurangi} Menit | Guest {nama}."),
                }),
            )
        }
        Err(e) => gagal(400, e),
    }
}
