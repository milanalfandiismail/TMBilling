use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::{json, Value};

use super::common::{gagal, St};
use crate::middleware::auth::{shift_required, Kasir};
use crate::services::member::member_service;
use crate::utils::http;

/// `selections` atau `paket_id` + `qty`; baris pertama adalah member target.
fn ambil_target(data: &Value) -> Result<(i64, Vec<(i64, i64)>), String> {
    let member_id = data
        .get("member_id")
        .and_then(|v| {
            v.as_i64()
                .or_else(|| v.as_str().and_then(|s| s.parse().ok()))
        })
        .ok_or("Member tidak ditemukan")?;
    let mut selections = Vec::new();
    if let Some(items) = data.get("selections").and_then(|v| v.as_array()) {
        for item in items {
            let paket_id = item
                .get("paket_id")
                .and_then(|v| {
                    v.as_i64()
                        .or_else(|| v.as_str().and_then(|s| s.parse().ok()))
                })
                .ok_or("Paket belum dipilih")?;
            let qty = item
                .get("qty")
                .and_then(|v| {
                    v.as_i64()
                        .or_else(|| v.as_str().and_then(|s| s.parse().ok()))
                })
                .unwrap_or(1);
            selections.push((paket_id, qty));
        }
    }
    if selections.is_empty() {
        let paket_id = data
            .get("paket_id")
            .and_then(|v| {
                v.as_i64()
                    .or_else(|| v.as_str().and_then(|s| s.parse().ok()))
            })
            .ok_or("Paket belum dipilih")?;
        let qty = data
            .get("qty")
            .and_then(|v| {
                v.as_i64()
                    .or_else(|| v.as_str().and_then(|s| s.parse().ok()))
            })
            .unwrap_or(1);
        if qty <= 0 {
            return Err("Kuantitas harus minimal 1".into());
        }
        selections.push((paket_id, qty));
    }
    Ok((member_id, selections))
}

pub async fn tambah_waktu(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }
    let data: Value = http::parse_json(&body);
    let (member_id, selections) = match ambil_target(&data) {
        Ok(v) => v,
        Err(e) => return gagal(400, e),
    };
    let metode = data.get("metode_pembayaran").and_then(|v| v.as_str());
    let client_id = data.get("client_request_id").and_then(|v| v.as_str());
    match member_service::tambah_waktu(
        &state,
        member_id,
        &selections,
        metode,
        &kasir.user.username,
        client_id,
    )
    .await
    {
        Ok(()) => http::json(
            200,
            json!({"success": true, "message": "Waktu berhasil ditambah"}),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn riwayat(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }
    match member_service::riwayat(&state, id).await {
        Ok(data) => http::json(200, data),
        Err(e) => gagal(400, e),
    }
}

pub async fn refund(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }
    let data: Value = http::parse_json(&body);
    let member_id = data
        .get("member_id")
        .and_then(|v| {
            v.as_i64()
                .or_else(|| v.as_str().and_then(|s| s.parse().ok()))
        })
        .unwrap_or(0);
    let transaksi_id = data
        .get("transaksi_id")
        .and_then(|v| {
            v.as_i64()
                .or_else(|| v.as_str().and_then(|s| s.parse().ok()))
        })
        .unwrap_or(0);
    match member_service::refund(&state, member_id, transaksi_id, &kasir.user.username).await {
        Ok(info) => http::json(
            200,
            json!({
                "success": true,
                "message": format!(
                    "Refund berhasil: -{} Menit |  Member {}.",
                    info["durasi_dikurangi"].as_i64().unwrap_or(0),
                    info["username"].as_str().unwrap_or("")
                ),
            }),
        ),
        Err(e) => gagal(400, e),
    }
}
