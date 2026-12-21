//! Pemicu dan unggah screenshot.

use axum::body::Bytes;
use axum::extract::{ConnectInfo, Path, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;
use std::net::SocketAddr;

use super::common::{gagal, St};
use crate::middleware::auth::{self, Kasir};
use crate::repositories::pc as pc_repo;
use crate::services::monitor::screenshot;
use crate::services::settings::settings_service;
use crate::utils::{http, logger};

pub async fn screenshot_trigger(
    State(state): St,
    kasir: Kasir,
    Path(pc_id): Path<i64>,
) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    // klien Tauri membaca perintah screenshot dari command pada /client/status (antrean reguler)
    let now_ms = chrono::Utc::now().timestamp_millis();
    let deadline = state.screenshot_requests.mulai(pc.id, now_ms);
    state.commands.regular.hapus_screenshot(pc.id);
    state.commands.regular.push(pc.id, "screenshot");
    logger::rec(
        &kasir.user.username,
        "REMOTE_SCREENSHOT_TRIGGER",
        &format!("Permintaan Screenshot dikirim ke PC {}", pc.kode),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Perintah screenshot berhasil dikirim ke {}", pc.kode), "deadline_ms": deadline, "remaining_ms": (deadline - now_ms).max(0)}),
    )
}

pub async fn screenshot_upload(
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
        state.mismatch.record(&peer.ip().to_string(), None);
        return gagal(
            401,
            "Akses ditolak. API Key tidak valid atau belum dikonfigurasi",
        );
    }
    let ip = if peer.ip().is_loopback() {
        headers
            .get("cf-connecting-ip")
            .and_then(|v| v.to_str().ok())
            .map(|v| v.to_string())
            .unwrap_or_else(|| peer.ip().to_string())
    } else {
        peer.ip().to_string()
    };
    let pc = match pc_repo::find_aktif_by_ip(&state.pool, &ip).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "IP PC tidak dikenal"),
    };
    if body.is_empty() {
        return gagal(400, "Data gambar kosong");
    }
    let st = std::sync::Arc::clone(&state);
    let kode = pc.kode.clone();
    let isi = body.to_vec();
    let hasil = tokio::task::spawn_blocking(move || screenshot::simpan(&st, &kode, &isi))
        .await
        .unwrap_or_else(|e| Err(e.to_string()));
    if let Err(e) = hasil {
        logger::rec(
            "system",
            "SCREENSHOT_UPLOAD_ERROR",
            &format!("Gagal simpan screenshot: {e}"),
        );
        return gagal(
            if e == "Data gambar tidak valid" {
                400
            } else {
                500
            },
            if e == "Data gambar tidak valid" {
                "Data gambar tidak valid"
            } else {
                "Gagal memproses screenshot"
            },
        );
    }
    state.screenshot_requests.selesai(pc.id);
    logger::rec(
        "system",
        "SCREENSHOT_UPLOAD",
        &format!("Screenshot PC {} berhasil disimpan", pc.kode),
    );
    http::json(
        200,
        json!({"success": true, "message": "Screenshot berhasil diunggah"}),
    )
}
