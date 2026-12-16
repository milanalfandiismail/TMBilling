use axum::{extract::State, response::Response};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::sync::Arc;

use super::helpers::{format_bytes, update_exe_path, update_folder};
use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::http;

/// GET /api/v1/kasir/settings/client-update
/// Mendapatkan status dan metadata paket biner TMBilling.exe saat ini
pub async fn get_info(State(state): State<Arc<AppState>>, kasir: Kasir) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }

    let folder = update_folder(&state);
    let _ = tokio::fs::create_dir_all(&folder).await;
    let path = update_exe_path(&state);

    if !path.exists() {
        return http::json(
            200,
            json!({
                "success": true,
                "exists": false,
                "filename": "TMBilling.exe",
                "file_size": 0,
                "file_size_formatted": "-",
                "sha256": Value::Null,
                "modified_at": Value::Null
            }),
        );
    }

    match tokio::fs::metadata(&path).await {
        Ok(meta) => {
            let size = meta.len();
            let modified = meta
                .modified()
                .ok()
                .map(|t| {
                    let dt: chrono::DateTime<chrono::Local> = t.into();
                    dt.format("%Y-%m-%d %H:%M:%S").to_string()
                })
                .unwrap_or_else(|| "-".to_string());

            let sha256 = match tokio::fs::read(&path).await {
                Ok(bytes) => hex::encode(Sha256::digest(&bytes)),
                Err(_) => "-".to_string(),
            };

            http::json(
                200,
                json!({
                    "success": true,
                    "exists": true,
                    "filename": "TMBilling.exe",
                    "file_size": size,
                    "file_size_formatted": format_bytes(size),
                    "sha256": sha256,
                    "modified_at": modified
                }),
            )
        }
        Err(e) => http::json(500, json!({"success": false, "error": e.to_string()})),
    }
}
