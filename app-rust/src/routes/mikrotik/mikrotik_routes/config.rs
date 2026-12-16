use axum::body::Bytes;
use axum::extract::State;
use axum::response::Response;
use serde_json::json;

use crate::middleware::auth::{self, Kasir};
use crate::repositories::mikrotik as cfg_repo;
use crate::utils::{http, logger, validators};

use super::common::St;

pub async fn get_config(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    match cfg_repo::get_instance(&state.pool).await {
        Ok(c) => http::json(
            200,
            json!({"success": true, "data": {
                "enabled": c.enabled,
                "host": c.host.unwrap_or_default(),
                "port": c.port,
                "username": c.username.unwrap_or_default(),
                "password": c.password.unwrap_or_default(),
                "hotspot_profile": c.hotspot_profile.unwrap_or_else(|| "default".into()),
            }}),
        ),
        Err(e) => http::json(500, json!({"error": e.to_string()})),
    }
}

pub async fn save_config(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    let cfg = match cfg_repo::get_instance(&state.pool).await {
        Ok(c) => c,
        Err(e) => return http::json(500, json!({"error": e.to_string()})),
    };
    let enabled = data
        .get("enabled")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let host = data
        .get("host")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    let username = data
        .get("username")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    let host = if enabled {
        match validators::text(&host, 1, 255, "Host MikroTik", true) {
            Ok(v) => v,
            Err(e) => return http::json(400, json!({"error": e})),
        }
    } else {
        host
    };
    let username = if enabled {
        match validators::text(&username, 1, 64, "Username MikroTik", true) {
            Ok(v) => v,
            Err(e) => return http::json(400, json!({"error": e})),
        }
    } else {
        username
    };
    let port = match validators::int_range(
        data.get("port").unwrap_or(&json!(8728)),
        1,
        65535,
        "Port MikroTik",
    ) {
        Ok(v) => v,
        Err(e) => return http::json(400, json!({"error": e})),
    };
    let password = data
        .get("password")
        .and_then(|v| v.as_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let profile = match validators::text(
        data.get("hotspot_profile")
            .and_then(|v| v.as_str())
            .unwrap_or("default"),
        1,
        64,
        "Profile Hotspot",
        false,
    ) {
        Ok(v) if v.is_empty() => "default".to_string(),
        Ok(v) => v,
        Err(e) => return http::json(400, json!({"error": e})),
    };
    let _guard = state.write().await;
    match cfg_repo::save(
        &state.pool,
        cfg_repo::SaveConfig {
            id: cfg.id,
            enabled,
            host: &host,
            port: port as i64,
            username: &username,
            password: password.as_deref(),
            profile: &profile,
        },
    )
    .await
    {
        Ok(()) => {
            logger::rec(
                &kasir.user.username,
                "MIKROTIK_CONFIG",
                &format!("Konfigurasi MikroTik diperbarui (Enabled: {enabled})"),
            );
            http::json(
                200,
                json!({"success": true, "message": "Pengaturan MikroTik berhasil disimpan"}),
            )
        }
        Err(e) => http::json(500, json!({"error": e.to_string()})),
    }
}
