use super::common::{angka, gagal, St};
use crate::middleware::auth::{shift_required, Kasir};
use crate::services::blackout::blackout_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;

pub async fn resolve_member(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    match blackout_service::resolve_member(&state, id, &kasir.user.username).await {
        Ok(hasil) => {
            let saldo = hasil["saldo_kembali"].as_i64().unwrap_or(0);
            let username = hasil["username"].as_str().unwrap_or("");
            http::json(
                200,
                json!({
                    "success": true,
                    "message": format!("Saldo {saldo}m dikembalikan ke {username}"),
                }),
            )
        }
        Err(e) => gagal(400, e),
    }
}

pub async fn resolve_guest_sama(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    match blackout_service::resolve_guest_sama(&state, id, &kasir.user.username).await {
        Ok(hasil) => {
            let nama = hasil["nama_guest"].as_str().unwrap_or("Guest");
            let pc = hasil["pc"].as_str().unwrap_or("-");
            let sisa = hasil["sisa_menit"].as_i64().unwrap_or(0);
            http::json(
                200,
                json!({
                    "success": true,
                    "message": format!("Guest {nama} lanjut di PC {pc} ({sisa}m)"),
                }),
            )
        }
        Err(e) => gagal(400, e),
    }
}

pub async fn resolve_guest_lanjut(
    State(state): St,
    kasir: Kasir,
    Path(id): Path<i64>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    let pc_baru = angka(&v, "pc_baru_id");
    if pc_baru.is_none() {
        return gagal(400, "PC tujuan wajib diisi".into());
    }
    match blackout_service::resolve_guest_lanjut(&state, id, pc_baru, &kasir.user.username).await {
        Ok(hasil) => {
            let nama = hasil["nama_guest"].as_str().unwrap_or("Guest");
            let pc = hasil["pc_baru"].as_str().unwrap_or("-");
            let sisa = hasil["sisa_menit"].as_i64().unwrap_or(0);
            http::json(
                200,
                json!({
                    "success": true,
                    "message": format!("Guest {nama} pindah ke {pc} ({sisa}m)"),
                }),
            )
        }
        Err(e) => gagal(400, e),
    }
}

pub async fn resolve_tutup(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    match blackout_service::resolve_tutup(&state, id, &kasir.user.username).await {
        Ok(hasil) => {
            let target = hasil["target"].as_str().unwrap_or("-");
            http::json(
                200,
                json!({
                    "success": true,
                    "message": format!("Catatan blackout {target} ditutup"),
                }),
            )
        }
        Err(e) => gagal(400, e),
    }
}
