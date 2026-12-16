//! Remote action tunggal dan batch.

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::{json, Value};

use super::common::{gagal, sesi_system, St};
use crate::middleware::auth::{self, Kasir};
use crate::repositories::pc as pc_repo;
use crate::utils::{http, logger};

pub async fn remote_action(
    State(state): St,
    kasir: Kasir,
    Path((pc_id, action)): Path<(i64, String)>,
) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    if action != "shutdown" && action != "restart" && action != "update" {
        return gagal(400, "Aksi tidak valid");
    }
    let pc = match pc_repo::get_by_id(&state.pool, pc_id).await {
        Ok(Some(pc)) => pc,
        _ => return gagal(404, "PC tidak ditemukan"),
    };
    if sesi_system(&state, pc.id, pc.is_admin_mode.unwrap_or(false)).await {
        return gagal(
            403,
            "Aksi operasional (Restart/Shutdown) tidak diizinkan pada PC dalam mode SYSTEM",
        );
    }
    // Dieksekusi aplikasi Tauri dari antrean reguler; TMMonitor tidak mengenal restart/shutdown.
    state.commands.regular.push(pc.id, &action);
    let label = match action.as_str() {
        "shutdown" => "Shutdown",
        "update" => "Update klien",
        _ => "Restart",
    };
    logger::rec(
        &kasir.user.username,
        "REMOTE_ACTION",
        &format!("Perintah {label} dikirim ke PC {}", pc.kode),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Perintah {label} berhasil dikirim ke {}", pc.kode)}),
    )
}

pub async fn remote_batch(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    if let Err(res) = auth::shift_required(&state, &kasir).await {
        return res;
    }
    let data = http::parse_json(&body);
    let action = data.get("action").and_then(|v| v.as_str()).unwrap_or("");
    if action != "shutdown" && action != "restart" {
        return gagal(
            400,
            "Aksi batch tidak valid (hanya shutdown/restart; update klien harus dilakukan per-PC)",
        );
    }
    let ids: Vec<i64> = data
        .get("pc_ids")
        .and_then(|v| v.as_array())
        .map(|a| a.iter().filter_map(|v| v.as_i64()).collect())
        .unwrap_or_default();
    if ids.is_empty() {
        return gagal(400, "Daftar PC (pc_ids) harus berupa array non-kosong");
    }
    let label = match action {
        "shutdown" => "Shutdown",
        "update" => "Update klien",
        _ => "Restart",
    };
    let mut sukses: Vec<String> = Vec::new();
    let mut errors: Vec<Value> = Vec::new();
    for id in ids {
        let pc = match pc_repo::get_by_id(&state.pool, id).await {
            Ok(Some(pc)) => pc,
            _ => {
                errors.push(json!({"pc_id": id, "error": "PC tidak ditemukan"}));
                continue;
            }
        };
        if sesi_system(&state, pc.id, pc.is_admin_mode.unwrap_or(false)).await {
            errors.push(json!({
                "pc_id": id,
                "pc_kode": pc.kode,
                "error": "Aksi operasional tidak diizinkan pada PC mode SYSTEM",
            }));
            continue;
        }
        // Batch memakai antrean yang sama dengan aksi tunggal (dibaca aplikasi Tauri).
        state.commands.regular.push(pc.id, action);
        logger::rec(
            &kasir.user.username,
            "REMOTE_ACTION_BATCH",
            &format!("Perintah {label} batch dikirim ke PC {}", pc.kode),
        );
        sukses.push(pc.kode.clone());
    }
    http::json(
        200,
        json!({
            "success": !sukses.is_empty(),
            "success_pcs": sukses,
            "errors": errors,
            "total_success": sukses.len(),
            "total_failed": errors.len(),
        }),
    )
}
