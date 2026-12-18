use super::package::{mulai_pembaruan, tulis_paket_async};
use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

pub async fn upload(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    mut form: axum::extract::Multipart,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let mut bytes: Option<Vec<u8>> = None;
    while let Ok(Some(field)) = form.next_field().await {
        if field.file_name().is_some() || field.name() == Some("file") {
            if let Ok(b) = field.bytes().await {
                if b.is_empty() {
                    return http::json(400, json!({"error": "File update wajib dipilih"}));
                }
                bytes = Some(b.to_vec());
                break;
            }
        }
    }
    let payload = match bytes {
        Some(b) => b,
        None => return http::json(400, json!({"error": "File update wajib dipilih"})),
    };
    if !crate::utils::idempotency::claim("update_zip") {
        return http::json(
            409,
            json!({"error": "Pembaruan lain sedang berjalan. Tunggu hingga selesai lalu ulangi."}),
        );
    }
    let hasil = tulis_paket_async(&st, payload).await;
    crate::utils::idempotency::release("update_zip");
    match hasil {
        Ok(_) => {
            mulai_pembaruan(&st);
            http::json(
                202,
                json!({"success": true, "message": "Berkas berhasil diunggah. Server sedang memperbarui dan akan dimulai ulang..."}),
            )
        }
        Err(e) => http::json(400, json!({"error": e})),
    }
}
