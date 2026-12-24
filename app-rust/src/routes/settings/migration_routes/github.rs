use super::package::{mulai_pembaruan, paket_path, validasi_paket_async, PaketSementara};
use super::probe::{ps, release, server_asset};
use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

pub async fn update_github(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = match release().await {
        Ok(v) => v,
        Err(e) => return http::json(500, json!({"error": e})),
    };
    let asset = match server_asset(&data) {
        Some(a) => a,
        None => {
            return http::json(
                400,
                json!({"error": "Asset paket pembaruan server tidak ditemukan di rilis GitHub"}),
            )
        }
    };
    let url = asset
        .get("browser_download_url")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    if !url.starts_with("https://github.com/milanalfandiismail/")
        && !url.starts_with("https://objects.githubusercontent.com/")
    {
        return http::json(
            400,
            json!({"error": "URL unduhan tidak diizinkan. Hanya domain rilis resmi GitHub yang diperbolehkan."}),
        );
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
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    let out_file_str = path.to_string_lossy().replace('\'', "''");
    let safe_url = url.replace('\'', "''");
    let cmd = format!(
        "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -UseBasicParsing -Uri '{safe_url}' -OutFile '{out_file_str}'"
    );
    let hasil = match ps(&cmd).await {
        Ok(_) => validasi_paket_async(&st).await,
        Err(e) => Err(e),
    };
    match hasil {
        Ok(_) => {
            paket.pertahankan();
            mulai_pembaruan(&st, guard);
            crate::utils::logger::rec(
                "admin",
                "APPLICATION_UPDATE",
                "Pembaruan otomatis dari GitHub dipicu melalui dashboard",
            );
            http::json(
                202,
                json!({"success": true, "message": "Pembaruan berhasil diunduh. Server sedang memperbarui dan akan dimulai ulang..."}),
            )
        }
        Err(e) => http::json(400, json!({"error": e})),
    }
}
