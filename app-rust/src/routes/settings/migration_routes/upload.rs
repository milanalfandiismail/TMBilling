use super::package::{mulai_pembaruan, paket_path, validasi_paket_async, PaketSementara};
use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;
use tokio::io::AsyncWriteExt;

pub(super) const MAKS_BYTE: u64 = 500 * 1024 * 1024;

pub(super) fn melebihi_batas(total: u64) -> bool {
    total > MAKS_BYTE
}

pub async fn upload(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    mut form: axum::extract::Multipart,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let guard = match crate::utils::idempotency::IdempotencyGuard::acquire(Some("update_zip")) {
        Ok(g) => g,
        Err(_) => {
            return http::json(
                409,
                json!({"error": "Pembaruan lain sedang berjalan. Tunggu hingga selesai lalu ulangi."}),
            );
        }
    };
    let path = paket_path(&st.cfg.root);
    let mut paket = PaketSementara::baru(path.clone());
    let hasil: Result<(), String> = async {
        if let Some(parent) = path.parent() {
            tokio::fs::create_dir_all(parent)
                .await
                .map_err(|e| e.to_string())?;
        }
        let mut file = tokio::fs::File::create(&path)
            .await
            .map_err(|e| e.to_string())?;
        let mut total: u64 = 0;
        let mut ketemu = false;
        while let Ok(Some(mut field)) = form.next_field().await {
            if field.file_name().is_some() || field.name() == Some("file") {
                ketemu = true;
                while let Some(chunk) = field.chunk().await.map_err(|e| e.to_string())? {
                    total += chunk.len() as u64;
                    if melebihi_batas(total) {
                        return Err("Ukuran paket melebihi batas 500 MB".to_string());
                    }
                    file.write_all(&chunk).await.map_err(|e| e.to_string())?;
                }
                break;
            }
        }
        drop(file);
        if !ketemu || total == 0 {
            return Err("File update wajib dipilih".to_string());
        }
        validasi_paket_async(&st).await
    }
    .await;
    match hasil {
        Ok(_) => {
            paket.pertahankan();
            mulai_pembaruan(&st, guard);
            http::json(
                202,
                json!({"success": true, "message": "Berkas berhasil diunggah. Server sedang memperbarui dan akan dimulai ulang..."}),
            )
        }
        Err(e) => http::json(400, json!({"error": e})),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn batas_unggah_tepat_500mb_diterima_lebih_ditolak() {
        assert!(!melebihi_batas(MAKS_BYTE));
        assert!(melebihi_batas(MAKS_BYTE + 1));
    }
}
