use crate::middleware::auth::{admin_only, Kasir};
use crate::services::backup::backup_service as svc;
use crate::state::AppState;
use crate::utils::http;
use axum::{
    body::Body,
    extract::{Path, State},
    http::{header, HeaderValue, StatusCode},
    response::Response,
};
use serde_json::json;
use std::sync::Arc;

fn berkas(st: &AppState, filename: &str) -> Result<std::path::PathBuf, (u16, String)> {
    if filename.contains('/') || filename.contains('\\') || !filename.ends_with(".zip") {
        return Err((403, "Akses ditolak".into()));
    }
    let path = svc::dir(st).join(filename);
    if !path.is_file() {
        return Err((404, "File tidak ditemukan".into()));
    }
    Ok(path)
}

pub async fn download(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    Path(filename): Path<String>,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let path = match berkas(&st, &filename) {
        Ok(p) => p,
        Err((code, pesan)) => return http::json(code, json!({"success": false, "error": pesan})),
    };
    match tokio::fs::read(&path).await {
        Ok(bytes) => {
            crate::utils::logger::rec(
                "admin",
                "DATABASE_DOWNLOAD",
                &format!("User mendownload backup: {filename}"),
            );
            let mut res = Response::new(Body::from(bytes));
            *res.status_mut() = StatusCode::OK;
            res.headers_mut().insert(
                header::CONTENT_TYPE,
                HeaderValue::from_static("application/zip"),
            );
            if let Ok(v) = HeaderValue::from_str(&format!("attachment; filename=\"{filename}\"")) {
                res.headers_mut().insert(header::CONTENT_DISPOSITION, v);
            }
            res
        }
        Err(e) => http::json(500, json!({"success": false, "error": e.to_string()})),
    }
}

pub async fn hapus(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    Path(filename): Path<String>,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let path = match berkas(&st, &filename) {
        Ok(p) => p,
        Err((code, pesan)) => return http::json(code, json!({"success": false, "error": pesan})),
    };
    match tokio::fs::remove_file(&path).await {
        Ok(_) => {
            crate::utils::logger::rec(
                "admin",
                "BACKUP_DELETE",
                &format!("User menghapus backup lokal: {filename}"),
            );
            http::json(
                200,
                json!({"success": true, "message": "File backup berhasil dihapus!"}),
            )
        }
        Err(e) => http::json(500, json!({"success": false, "error": e.to_string()})),
    }
}
