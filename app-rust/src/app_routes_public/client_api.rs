//! Route API publik untuk client, TV, dan monitor.

use crate::routes::client::client_routes;
use crate::routes::monitor::monitor_routes;
use crate::routes::public::tv_public_routes;
use crate::services::monitor::screenshot::BATAS_BYTE;
use crate::state::AppState;
use axum::extract::DefaultBodyLimit;
use axum::routing::{get, post};
use axum::Router;
use std::sync::Arc;

pub(crate) fn client_api_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/v1/public/tv/data", get(tv_public_routes::data))
        .route("/api/v1/public/monitor/", post(monitor_routes::receive))
        .route("/api/v1/public/monitor", post(monitor_routes::receive))
        .route(
            "/api/v1/public/monitor/screenshot/upload",
            post(monitor_routes::screenshot_upload).layer(DefaultBodyLimit::max(BATAS_BYTE)),
        )
        .route(
            "/api/v1/public/client/screenshot/upload",
            post(monitor_routes::screenshot_upload).layer(DefaultBodyLimit::max(BATAS_BYTE)),
        )
        .route(
            "/api/v1/public/client/identify",
            post(client_routes::identify),
        )
        .route("/api/v1/public/client/status", post(client_routes::status))
        .route(
            "/api/v1/public/client/update.exe",
            get(client_routes::update_exe),
        )
        .route(
            "/api/v1/public/client/selesai",
            post(client_routes::selesai),
        )
        .route(
            "/api/v1/public/client/admin-login",
            post(client_routes::admin_login),
        )
        .route(
            "/api/v1/public/client/emergency-login",
            post(client_routes::emergency_login),
        )
        .route(
            "/api/v1/public/client/afk-lock",
            post(client_routes::afk_lock),
        )
        .route(
            "/api/v1/public/client/afk-unlock",
            post(client_routes::afk_unlock),
        )
        .route("/api/v1/public/client/warnet", get(client_routes::warnet))
        .route(
            "/api/v1/public/client/vnc_ready",
            post(client_routes::vnc_ready),
        )
        .route(
            "/api/v1/public/client/vnc_stopped",
            post(client_routes::vnc_stopped),
        )
        .route(
            "/api/v1/public/client/fast_poll",
            post(client_routes::fast_poll),
        )
        .route(
            "/api/v1/public/client/vnc_poll",
            post(client_routes::fast_poll),
        )
}
