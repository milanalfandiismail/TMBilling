use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

use super::helpers::update_exe_path;
use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::{http, logger};

/// DELETE /api/v1/kasir/settings/client-update
/// Menghapus berkas paket update biner dari server
pub async fn delete_package(State(state): State<Arc<AppState>>, kasir: Kasir) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }

    let path = update_exe_path(&state);
    if path.exists() {
        if let Err(e) = tokio::fs::remove_file(&path).await {
            return http::json(
                500,
                json!({"success": false, "error": format!("Gagal menghapus file: {}", e)}),
            );
        }
    }

    logger::rec(
        &kasir.user.username,
        "CLIENT_UPDATE_DELETE",
        "Menghapus paket update biner TMBilling.exe dari server",
    );

    http::json(
        200,
        json!({"success": true, "message": "Paket update berhasil dihapus"}),
    )
}
