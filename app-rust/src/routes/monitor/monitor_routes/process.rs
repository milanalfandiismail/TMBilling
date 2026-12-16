//! Kontrol proses dan baseline hardware.

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::json;

use super::common::{gagal, St};
use crate::middleware::auth::{self, Kasir};
use crate::repositories::pc as pc_repo;
use crate::services::hardware::hardware_service;
use crate::utils::{http, logger};

pub async fn trigger_proses(State(state): St, kasir: Kasir, Path(pc_id): Path<i64>) -> Response {
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    state.commands.fast.push(pc.id, "refresh_processes");
    logger::rec(
        &kasir.user.username,
        "REMOTE_REFRESH_PROCESSES_TRIGGER",
        &format!("Permintaan Refresh Proses dikirim ke PC {}", pc.kode),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Permintaan pembaruan proses berhasil dikirim ke {}", pc.kode)}),
    )
}

pub async fn kill_proses(
    State(state): St,
    kasir: Kasir,
    Path(pc_id): Path<i64>,
    body: Bytes,
) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    let data = http::parse_json(&body);
    let nama = data
        .get("process_name")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if nama.is_empty() {
        return gagal(400, "Nama proses harus diisi");
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    state.commands.fast.push(pc.id, &format!("kill:{nama}"));
    logger::rec(
        &kasir.user.username,
        "REMOTE_KILL",
        &format!("Perintah Kill Process '{nama}' dikirim ke PC {}", pc.kode),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Perintah mengakhiri proses {nama} berhasil dikirim ke {}", pc.kode)}),
    )
}

pub async fn baseline(State(state): St, kasir: Kasir, Path(pc_id): Path<i64>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    match hardware_service::update_baseline(&state, pc_id, &kasir.user.username).await {
        Ok(kode) => http::json(
            200,
            json!({"success": true, "message": format!("Baseline hardware PC {kode} berhasil diperbarui")}),
        ),
        Err(e) => gagal(400, e),
    }
}
