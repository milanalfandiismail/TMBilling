//! Unggah gambar QRIS.

use crate::middleware::auth::{admin_only, Kasir};
use crate::services::settings::settings_service as settings;
use crate::state::AppState;
use crate::utils::http;
use axum::{
    extract::{Multipart, State},
    response::Response,
};
use serde_json::json;
use std::sync::Arc;

pub async fn upload_qris(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    mut form: Multipart,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let mut berkas: Option<(String, Vec<u8>)> = None;
    while let Ok(Some(field)) = form.next_field().await {
        if field.name() == Some("file") || field.file_name().is_some() {
            let name = field.file_name().unwrap_or("qris").to_string();
            if let Ok(bytes) = field.bytes().await {
                berkas = Some((name, bytes.to_vec()));
                break;
            }
        }
    }
    let (name, bytes) = match berkas {
        Some(v) if !v.0.is_empty() => v,
        _ => return http::json(400, json!({"error": "File QRIS wajib diunggah"})),
    };
    let ext = name.rsplit('.').next().unwrap_or("").to_lowercase();
    if !["png", "jpg", "jpeg", "gif", "webp"].contains(&ext.as_str()) {
        return http::json(
            400,
            json!({"error": "Ekstensi file tidak diizinkan (Gunakan: png, jpg, jpeg, gif, webp)"}),
        );
    }
    let folder = st.cfg.upload_dir.join("qris");
    let fname = format!("qris_{}.png", chrono::Local::now().timestamp());
    let folder_clone = folder.clone();
    let fname_clone = fname.clone();
    let res = tokio::task::spawn_blocking(move || -> Result<(), (u16, &'static str)> {
        let img = match image::load_from_memory(&bytes) {
            Ok(i) => i,
            Err(_) => return Err((400, "File gambar tidak valid")),
        };
        if img.width() > 8000 || img.height() > 8000 {
            return Err((400, "Dimensi gambar terlalu besar (maksimal 8000x8000)"));
        }
        let img = if img.width() > 800 || img.height() > 800 {
            img.resize(800, 800, image::imageops::FilterType::Lanczos3)
        } else {
            img
        };
        let _ = std::fs::create_dir_all(&folder_clone);
        if img.save(folder_clone.join(&fname_clone)).is_err() {
            return Err((500, "Gagal menyimpan file QRIS"));
        }
        Ok(())
    })
    .await;

    match res {
        Ok(Ok(())) => {}
        Ok(Err((code, msg))) => return http::json(code, json!({"error": msg})),
        Err(e) => return http::json(500, json!({"error": e.to_string()})),
    }

    let url = format!("/static/uploads/qris/{fname}");
    if let Err(e) = settings::set(&st, "qris_image_url", &url).await {
        return http::json(500, json!({"error": e.to_string()}));
    }
    http::json(
        200,
        json!({"success": true, "qris_url": url, "message": "QRIS berhasil diperbarui"}),
    )
}
