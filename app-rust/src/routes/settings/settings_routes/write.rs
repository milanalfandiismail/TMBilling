use super::common::{audit, GENERIC_KEYS, GENERIC_PREFIXES};
use crate::middleware::auth::{admin_only, Kasir};
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::{http, validators};
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::{json, Value};
use std::sync::Arc;

pub async fn auto_shutdown(
    State(state): State<Arc<AppState>>,
    kasir: Kasir,
    body: Bytes,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    if data.is_null() {
        return http::err(400, "Request body diperlukan");
    }
    let timer = match validators::int_range(
        data.get("timer_seconds").unwrap_or(&Value::Null),
        30,
        600,
        "Timer Auto-Shutdown",
    ) {
        Ok(v) => v,
        Err(e) => return http::err(400, &e),
    };
    let old = settings_service::get_or(&state, "auto_shutdown_timer_seconds", "180").await;
    if let Err(e) =
        settings_service::set(&state, "auto_shutdown_timer_seconds", &timer.to_string()).await
    {
        return http::err(500, e.to_string());
    }
    audit(
        &kasir.user.username,
        "SETTINGS_AUTO_SHUTDOWN",
        &format!("Timer auto-shutdown diubah dari {old}s menjadi {timer}s"),
        Some(json!({"timer_sebelum": old, "timer_baru": timer})),
    );
    http::json(
        200,
        json!({"success": true, "message": "Timer berhasil diperbarui"}),
    )
}

pub async fn client_polling_interval(
    State(state): State<Arc<AppState>>,
    kasir: Kasir,
    body: Bytes,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    if data.is_null() {
        return http::err(400, "Request body diperlukan");
    }
    let raw = data.get("interval_seconds").or_else(|| data.get("value"));
    let old = settings_service::client_polling_interval(&state).await;
    let new = match settings_service::parse_polling_interval(raw) {
        Ok(v) => v,
        Err(e) => return http::err(400, &e),
    };
    if let Err(e) =
        settings_service::set(&state, "client_polling_interval_seconds", &new.to_string()).await
    {
        return http::err(500, e.to_string());
    }
    audit(
        &kasir.user.username,
        "SETTINGS_CLIENT_POLLING_INTERVAL",
        &format!("Interval polling client diubah dari {old}s menjadi {new}s"),
        Some(json!({"interval_sebelum": old, "interval_baru": new})),
    );
    http::json(
        200,
        json!({
            "success": true,
            "message": format!("Interval polling client berhasil diset ke {new} detik"),
            "interval_seconds": new
        }),
    )
}

pub async fn put_one(
    State(state): State<Arc<AppState>>,
    kasir: Kasir,
    Path(key): Path<String>,
    body: Bytes,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    let Some(value) = data.get("value").cloned().filter(|v| !v.is_null()) else {
        return http::err(400, "Nilai 'value' wajib diisi");
    };
    if key == "client_api_key" {
        return http::err(
            400,
            "Client API Key harus diubah lewat endpoint /api/v1/kasir/settings/apikey",
        );
    }
    if !GENERIC_KEYS.contains(&key.as_str()) && !GENERIC_PREFIXES.iter().any(|p| key.starts_with(p))
    {
        return http::err(
            400,
            format!("Setting '{key}' tidak boleh diubah lewat endpoint generik"),
        );
    }
    let text = match value {
        Value::String(s) => s,
        other => other.to_string(),
    };
    let text = if key == "warnet_announcement" {
        crate::utils::helpers::sanitize_html(&text)
    } else {
        text
    };
    if key == "payment_methods" {
        for method in text.split(',').map(str::trim).filter(|m| !m.is_empty()) {
            let low = method.to_lowercase();
            if low != "tunai" && (low.contains("tunai") || low.contains("cash")) {
                return http::err(
                    400,
                    format!("Metode '{method}' tidak valid. Uang fisik/cash sudah dikelola sebagai 'Tunai'. Tambahkan hanya metode digital/non-tunai."),
                );
            }
        }
    }
    let old = settings_service::get_or(&state, &key, "-").await;
    if let Err(e) = settings_service::set(&state, &key, &text).await {
        return http::err(500, e.to_string());
    }
    let action = if key == "payment_methods" {
        "PAYMENT_METHOD_CONFIG"
    } else {
        "SETTINGS_UPDATE"
    };
    audit(
        &kasir.user.username,
        action,
        &format!("Pengaturan '{key}' diperbarui"),
        Some(json!({"key": key, "old_value": old, "new_value": text})),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Setting '{key}' diperbarui")}),
    )
}
