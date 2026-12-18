use axum::extract::State;
use axum::response::Response;
use serde_json::json;
use std::sync::Arc;

use crate::middleware::auth::{self, Kasir};
use crate::services::settings::settings_service;
use crate::services::vnc::vnc_service;
use crate::state::AppState;
use crate::utils::{http, logger};

type St = State<Arc<AppState>>;

pub async fn status(State(_state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    http::json(
        200,
        json!({
            "success": true,
            "data": {
                "vnc_server_active": vnc_service::is_port_open_async("127.0.0.1", vnc_service::VNC_PORT).await,
                "websockify_active": vnc_service::is_port_open_async("127.0.0.1", vnc_service::LISTEN_PORT).await,
                "listen_port": vnc_service::LISTEN_PORT,
            }
        }),
    )
}

pub async fn start(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let aktif = vnc_service::is_port_open_async("127.0.0.1", vnc_service::VNC_PORT).await;
    let password = settings_service::get_or_create_vnc_password(&state).await;
    vnc_service::ensure_listener(state.clone());
    logger::rec(
        &kasir.user.username,
        "VNC_START",
        &format!(
            "Proxy VNC dijalankan pada port {} (VNC server {})",
            vnc_service::LISTEN_PORT,
            if aktif { "aktif" } else { "tidak aktif" }
        ),
    );
    if !aktif {
        return http::json(
            400,
            json!({
                "success": false,
                "error": "VNC Server lokal (port 5900) tidak aktif.",
                "vnc_password": password,
            }),
        );
    }
    http::json(
        200,
        json!({
            "success": true,
            "message": "Proxy VNC siap",
            "listen_port": vnc_service::LISTEN_PORT,
            "token": "server",
            "vnc_password": password,
        }),
    )
}
