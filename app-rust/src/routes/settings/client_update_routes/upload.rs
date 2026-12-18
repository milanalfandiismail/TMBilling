use axum::{
    extract::{Multipart, State},
    response::Response,
};
use serde_json::json;
use sha2::{Digest, Sha256};
use std::sync::Arc;
use tokio::io::AsyncWriteExt;

mod verify;

use super::helpers::{format_bytes, update_exe_path, update_folder};
use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::{http, logger};

/// POST /api/v1/kasir/settings/client-update/upload
/// Mengunggah biner TMBilling.exe baru via multipart/form-data
pub async fn upload_package(
    State(state): State<Arc<AppState>>,
    kasir: Kasir,
    mut form: Multipart,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }

    let folder = update_folder(&state);
    if let Err(e) = tokio::fs::create_dir_all(&folder).await {
        return http::json(
            500,
            json!({"success": false, "error": format!("Gagal membuat folder: {}", e)}),
        );
    }

    let tmp_path = folder.join("TMBilling.exe.upload.tmp");
    let final_path = update_exe_path(&state);

    let mut found_file = false;
    let mut total_bytes: u64 = 0;
    let mut hasher = Sha256::new();
    let mut header_bytes = Vec::with_capacity(2);
    let mut expected_sha: Option<String> = None;

    loop {
        let mut field = match form.next_field().await {
            Ok(Some(f)) => f,
            Ok(None) => break,
            Err(e) => {
                let _ = tokio::fs::remove_file(&tmp_path).await;
                let status = if e.status() == axum::http::StatusCode::PAYLOAD_TOO_LARGE {
                    413
                } else {
                    400
                };
                return http::json(
                    status,
                    json!({"success": false, "error": format!("Gagal membaca multipart form: {}", e.body_text())}),
                );
            }
        };

        let field_name = field.name().unwrap_or("").to_string();
        if field_name == "sha256" && field.file_name().is_none() {
            if let Ok(t) = field.text().await {
                let t = t.trim().to_lowercase();
                if !t.is_empty() {
                    expected_sha = Some(t);
                }
            }
            continue;
        }
        if field_name == "file" || field.file_name().is_some() {
            found_file = true;

            let mut out_file = match tokio::fs::File::create(&tmp_path).await {
                Ok(f) => f,
                Err(e) => {
                    return http::json(
                        500,
                        json!({"success": false, "error": format!("Gagal membuat file temporary: {}", e)}),
                    );
                }
            };

            loop {
                match field.chunk().await {
                    Ok(Some(chunk)) => {
                        if header_bytes.len() < 2 {
                            let take_len = (2 - header_bytes.len()).min(chunk.len());
                            header_bytes.extend_from_slice(&chunk[..take_len]);
                        }
                        hasher.update(&chunk);
                        total_bytes += chunk.len() as u64;
                        if let Err(e) = out_file.write_all(&chunk).await {
                            let _ = tokio::fs::remove_file(&tmp_path).await;
                            return http::json(
                                500,
                                json!({"success": false, "error": format!("Gagal menulis chunk: {}", e)}),
                            );
                        }
                    }
                    Ok(None) => break,
                    Err(e) => {
                        let _ = tokio::fs::remove_file(&tmp_path).await;
                        let status = if e.status() == axum::http::StatusCode::PAYLOAD_TOO_LARGE {
                            413
                        } else {
                            400
                        };
                        return http::json(
                            status,
                            json!({"success": false, "error": format!("Stream upload terputus: {}", e.body_text())}),
                        );
                    }
                }
            }

            let _ = out_file.flush().await;
            continue;
        }
    }

    if !found_file || total_bytes == 0 {
        let _ = tokio::fs::remove_file(&tmp_path).await;
        return http::json(
            400,
            json!({"success": false, "error": "Berkas biner TMBilling.exe tidak ditemukan atau kosong"}),
        );
    }

    // Validasi magic bytes Windows PE (MZ = 0x4D, 0x5A)
    if header_bytes.len() < 2 || header_bytes[0] != 0x4D || header_bytes[1] != 0x5A {
        let _ = tokio::fs::remove_file(&tmp_path).await;
        return http::json(
            400,
            json!({"success": false, "error": "Berkas yang diunggah bukan biner executable Windows (.exe) yang valid"}),
        );
    }

    let sha256 = hex::encode(hasher.finalize());

    if let Some(expected) = expected_sha.as_deref() {
        let format_valid = expected.len() == 64 && expected.bytes().all(|b| b.is_ascii_hexdigit());
        if !format_valid {
            let _ = tokio::fs::remove_file(&tmp_path).await;
            return http::json(
                400,
                json!({"success": false, "error": "Format SHA-256 ekspektasi tidak valid (harus 64 karakter hex)"}),
            );
        }
        if expected != sha256 {
            let _ = tokio::fs::remove_file(&tmp_path).await;
            return http::json(
                400,
                json!({"success": false, "error": format!("SHA-256 paket tidak cocok. Ekspektasi {expected}, berkas {sha256}")}),
            );
        }
    }

    if let Err(res) = verify::verify_github_digest(&tmp_path, &sha256).await {
        return res;
    }

    // Rename atomik berkas temporary menjadi TMBilling.exe
    if let Err(e) = tokio::fs::rename(&tmp_path, &final_path).await {
        let _ = tokio::fs::remove_file(&tmp_path).await;
        return http::json(
            500,
            json!({"success": false, "error": format!("Gagal memindahkan berkas paket: {}", e)}),
        );
    }

    let size_str = format_bytes(total_bytes);

    logger::rec(
        &kasir.user.username,
        "CLIENT_UPDATE_UPLOAD",
        &format!(
            "Upload paket update TMBilling.exe ({} | SHA256: {})",
            size_str, sha256
        ),
    );

    http::json(
        200,
        json!({
            "success": true,
            "message": "Paket update TMBilling.exe berhasil diunggah",
            "file_size": total_bytes,
            "file_size_formatted": size_str,
            "sha256": sha256
        }),
    )
}
