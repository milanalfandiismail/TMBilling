use crate::middleware::auth::{admin_only, Kasir};
use crate::services::backup::backup_service as svc;
use crate::services::backup::cloud;
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

pub async fn test_connection(
    State(_st): State<Arc<AppState>>,
    k: Kasir,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let mut data = http::parse_json(&body);
    let mentah = data
        .get("provider")
        .or_else(|| data.get("provider_type"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let kind = match mentah.to_lowercase().as_str() {
        "discord" | "webhook" => "webhook",
        "webdav" => "webdav",
        "gdrive" => "gdrive",
        "nas" => "nas",
        _ => "",
    };
    if kind.is_empty() {
        return http::err(400, "Provider type is required");
    }
    if kind == "webhook" {
        if let Some(v) = data.get("url").cloned() {
            data["webhook_url"] = v;
        }
    }
    if kind == "webdav" {
        for (dari, ke) in [
            ("url", "webdav_url"),
            ("username", "webdav_username"),
            ("password", "webdav_password"),
        ] {
            if let Some(v) = data.get(dari).cloned() {
                data[ke] = v;
            }
        }
    }
    if kind == "nas" {
        if let Some(v) = data.get("path").cloned() {
            data["nas_path"] = v;
        }
    }
    let target = match kind {
        "webhook" => data
            .get("webhook_url")
            .and_then(|v| v.as_str())
            .unwrap_or(""),
        "webdav" => data
            .get("webdav_url")
            .and_then(|v| v.as_str())
            .unwrap_or(""),
        "gdrive" => data.get("client_id").and_then(|v| v.as_str()).unwrap_or(""),
        "nas" => data.get("nas_path").and_then(|v| v.as_str()).unwrap_or(""),
        _ => "",
    };
    let wajib = match kind {
        "webhook" => ("Webhook URL is required", !target.is_empty()),
        "webdav" => ("WebDAV URL is required", !target.is_empty()),
        "gdrive" => {
            let secret = data
                .get("client_secret")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            let refresh = data
                .get("refresh_token")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            (
                "Client ID, Secret, and Refresh Token are required",
                !target.is_empty() && !secret.is_empty() && !refresh.is_empty(),
            )
        }
        "nas" => ("NAS path is required", !target.is_empty()),
        _ => ("Provider type is required", false),
    };
    if !wajib.1 {
        return http::err(400, wajib.0);
    }
    let nama = svc::provider_name(kind).unwrap_or(kind);
    let ok = cloud::test(kind, &data).await;
    crate::utils::logger::audit_json(
        "admin",
        "BACKUP_TEST_CONNECTION",
        "Tes koneksi provider backup",
        Some(crate::utils::logger::resolve_category(
            "BACKUP_TEST_CONNECTION",
        )),
        "",
        "",
        json!({"provider": kind, "success": ok}),
    );
    if ok {
        http::json(
            200,
            json!({"success": true, "message": format!("Koneksi ke {nama} Berhasil!")}),
        )
    } else {
        http::json(
            400,
            json!({"success": false, "error": format!("Koneksi ke {nama} Gagal! Silakan cek kredensial Anda.")}),
        )
    }
}
