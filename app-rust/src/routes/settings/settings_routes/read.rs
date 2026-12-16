use super::common::CASHIER_SAFE_SETTINGS;
use crate::middleware::auth::{admin_only, Kasir};
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::http;
use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::json;
use std::sync::Arc;

pub async fn get_all(State(state): State<Arc<AppState>>, kasir: Kasir) -> Response {
    let mut data = settings_service::get_all(&state).await;
    if kasir.user.role() == "admin" {
        data.insert(
            "client_api_key".into(),
            settings_service::client_api_key(&state).await,
        );
    } else {
        // shortcut: key baru yang perlu dibaca kasir harus ditambahkan ke daftar ini
        data.retain(|k, _| CASHIER_SAFE_SETTINGS.contains(&k.as_str()));
    }
    http::json(200, json!({"success": true, "settings": data}))
}

pub async fn get_one(
    State(state): State<Arc<AppState>>,
    kasir: Kasir,
    Path(key): Path<String>,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let default = match key.as_str() {
        "warnet_title" => Some("TMBilling"),
        "warnet_address" => Some("Jl. Merdeka No. 123, Kota"),
        "warnet_phone" => Some("0812-3456-7890"),
        "warnet_footer" => Some("Terima kasih, selamat bermain!"),
        _ => None,
    };
    let value = match settings_service::get(&state, &key)
        .await
        .or_else(|| default.map(str::to_string))
    {
        Some(v) => v,
        None => {
            return http::json(
                404,
                json!({"success": false, "error": format!("Setting '{key}' tidak ditemukan")}),
            )
        }
    };
    http::json(
        200,
        json!({"success": true, "key": key, "value": value, &key: value, "data": {"key": key.clone(), "value": value, &key: value}}),
    )
}
