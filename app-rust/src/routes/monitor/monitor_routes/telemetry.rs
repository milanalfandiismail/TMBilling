//! Telemetri hardware dan query monitor.

use axum::body::Bytes;
use axum::extract::{ConnectInfo, Path, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;
use std::net::SocketAddr;

use super::common::{gagal, St};
use crate::middleware::auth::{self, Kasir};
use crate::services::hardware::hardware_service;
use crate::services::settings::settings_service;
use crate::utils::{http, logger};

/// Telemetri dari agent: identitas PC hanya dari IP koneksi peer.
pub async fn receive(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let kirim = headers
        .get("x-client-key")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let harapan = settings_service::client_api_key(&state).await;
    if !crate::routes::client::client_routes::kunci_sama(kirim, &harapan) {
        logger::rec(
            "system",
            "API_KEY_GAGAL",
            &format!("Invalid/Missing API Key from {}", peer.ip()),
        );
        state.mismatch.record(&peer.ip().to_string(), None);
        return gagal(
            401,
            "Akses ditolak. API Key tidak valid atau belum dikonfigurasi",
        );
    }
    let ip = if peer.ip().is_loopback() {
        headers
            .get("cf-connecting-ip")
            .or_else(|| headers.get("x-forwarded-for"))
            .and_then(|v| v.to_str().ok())
            .map(|v| v.split(',').next().unwrap_or("").trim().to_string())
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| peer.ip().to_string())
    } else {
        peer.ip().to_string()
    };
    let data = http::parse_json(&body);
    match hardware_service::process_metric(&state, &ip, &data).await {
        Ok(hasil) => http::json(
            200,
            json!({
                "success": true,
                "message": format!("Metrics for {} saved", hasil.kode),
                "polling_interval": hasil.polling,
            }),
        ),
        Err((status, e)) => http::json(status, json!({"error": e})),
    }
}

pub async fn all(State(state): St, kasir: Kasir) -> Response {
    let _ = kasir;
    match hardware_service::list(&state).await {
        Ok(data) => http::json(200, json!({"success": true, "data": data})),
        Err(e) => http::json(500, json!({"error": e})),
    }
}

pub async fn one(State(state): St, kasir: Kasir, Path(pc_id): Path<i64>) -> Response {
    let _ = kasir;
    match hardware_service::one(&state, pc_id).await {
        Ok(data) => http::json(200, json!({"success": true, "data": data})),
        Err(e) => http::json(404, json!({"error": e})),
    }
}

pub async fn hapus(State(state): St, kasir: Kasir, Path(hardware_id): Path<i64>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    match hardware_service::delete(&state, hardware_id, &kasir.user.username).await {
        Ok(kode) => http::json(
            200,
            json!({"success": true, "message": format!("Data monitor PC {kode} berhasil dibersihkan")}),
        ),
        Err(e) => gagal(404, e),
    }
}

pub async fn proses(State(state): St, kasir: Kasir, Path(pc_id): Path<i64>) -> Response {
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    match hardware_service::processes(&state, pc_id).await {
        Ok((rows, stamp, label)) => http::json(
            200,
            json!({
                "success": true,
                "data": rows,
                "count": rows.len(),
                "last_updated": label,
                "last_updated_ts": stamp,
            }),
        ),
        Err(e) => gagal(500, e),
    }
}
