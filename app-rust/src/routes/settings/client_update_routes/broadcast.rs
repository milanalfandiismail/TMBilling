use axum::{body::Bytes, extract::State, response::Response};
use serde_json::{json, Value};
use std::sync::Arc;

use super::helpers::{is_pc_in_system_mode, update_exe_path};
use crate::middleware::auth::{admin_only, Kasir};
use crate::repositories::pc as pc_repo;
use crate::state::AppState;
use crate::utils::{http, logger};

/// POST /api/v1/kasir/settings/client-update/broadcast
/// Mengirimkan perintah update ke seluruh PC klien yang sedang aktif/online
pub async fn broadcast_update(
    State(state): State<Arc<AppState>>,
    kasir: Kasir,
    body: Bytes,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }

    let path = update_exe_path(&state);
    if !path.exists() {
        return http::json(
            400,
            json!({"success": false, "error": "Biner update TMBilling.exe belum diunggah ke server"}),
        );
    }

    let payload: Value = http::parse_json(&body);
    let target_ids: Option<Vec<i64>> = payload.get("pc_ids").and_then(|v| {
        v.as_array()
            .map(|arr| arr.iter().filter_map(|i| i.as_i64()).collect())
    });

    let pcs = match pc_repo::get_all(&state.pool, true, None, None).await {
        Ok(p) => p,
        Err(e) => return http::json(500, json!({"success": false, "error": e.to_string()})),
    };

    let mut queued = 0;
    for pc in pcs {
        if pc.is_admin_mode.unwrap_or(false) {
            continue;
        }
        if let Some(ref ids) = target_ids {
            if !ids.contains(&pc.id) {
                continue;
            }
        }
        if is_pc_in_system_mode(&state, pc.id, pc.is_admin_mode.unwrap_or(false)).await {
            continue;
        }

        state.commands.regular.push(pc.id, "update");
        queued += 1;
    }

    logger::rec(
        &kasir.user.username,
        "CLIENT_UPDATE_BROADCAST",
        &format!("Mengirim sinyal update massal ke {} PC klien", queued),
    );

    http::json(
        200,
        json!({
            "success": true,
            "message": format!("Perintah update berhasil diantrekan ke {} PC klien", queued),
            "queued_count": queued
        }),
    )
}
