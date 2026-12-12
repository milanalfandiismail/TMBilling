//! Router aplikasi: aset embed, health publik, dan guard whitelist.

use crate::assets::StaticAssets;
use crate::middleware::{csrf, security, whitelist};
use crate::routes::arsip::arsip_routes;
use crate::routes::auth::auth_kasir;
use crate::routes::backup::backup_routes;
use crate::routes::blackout::blackout_routes;
use crate::routes::client::client_routes;
use crate::routes::csp;
use crate::routes::dashboard::dashboard_routes;
use crate::routes::game::{game_public_routes, game_routes};
use crate::routes::grup::grup_routes;
use crate::routes::hardware::uptime_routes;
use crate::routes::maintenance::maintenance_routes;
use crate::routes::member::member_routes;
use crate::routes::menu::menu_routes;
use crate::routes::mikrotik::mikrotik_routes;
use crate::routes::monitor::monitor_routes;
use crate::routes::notes::note_routes;
use crate::routes::pages;
use crate::routes::paket::paket_routes;
use crate::routes::pc::pc_routes;
use crate::routes::public::health;
use crate::routes::public::member_portal;
use crate::routes::public::tv_public_routes;
use crate::routes::report::report_routes;
use crate::routes::server_monitor::server_monitor_routes;
use crate::routes::sesi::sesi_routes;
use crate::routes::settings::client_update_routes;
use crate::routes::settings::database_routes;
use crate::routes::settings::migration_routes;
use crate::routes::settings::network_routes;
use crate::routes::settings::settings_routes;
use crate::routes::shift::shift_routes;
use crate::routes::tournament::tournament_routes;
use crate::routes::tutorial::tutorial_routes;
use crate::routes::user::user_routes;
use crate::routes::vnc::vnc_routes;
use crate::state::AppState;
use axum::body::Body;
use axum::extract::{DefaultBodyLimit, Path};
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post, put};
use axum::Router;
use std::sync::Arc;

const IMMUTABLE: &str = "public, max-age=31536000, immutable";


#[path = "app_routes.rs"]
mod app_routes;

pub fn router(state: Arc<AppState>) -> Router {
    let guarded = Router::new()
        .route("/kasir/", get(pages::kasir_index))
        .route("/kasir", get(pages::kasir_index))
        .route("/kasir/documentation", get(pages::documentation))
        .route("/kasir/login", get(auth_kasir::login_page))
        .merge(app_routes::kasir_routes())
        .merge(app_routes::report_routes())
        .merge(app_routes::konten_routes())
        .merge(app_routes::ops_routes())
        .layer(axum::middleware::from_fn_with_state(state.clone(), csrf::guard))
        .layer(axum::middleware::from_fn_with_state(state.clone(), whitelist::guard));

    let monitor = app_routes::kasir_monitor_routes()
        .layer(axum::middleware::from_fn_with_state(state.clone(), csrf::guard))
        .layer(axum::middleware::from_fn_with_state(state.clone(), whitelist::guard));

    Router::new()
        .route("/api/v1/csp-report", post(csp::report))
        .route("/api/health", get(health::health))
        .route("/api/v1/public/health", get(health::health))
        .merge(app_routes::client_api_routes())
        .merge(app_routes::publik_routes())
        .merge(monitor)
        .merge(guarded)
        .route("/favicon.ico", get(|| static_file(Path("favicon.ico".to_string()))))
        .route("/static/{*path}", get(static_file))
        .layer(axum::middleware::from_fn(security::headers))
        .with_state(state)
}


async fn static_file(Path(path): Path<String>) -> Response {
    if path.contains("..") || path.contains('\\') || path.starts_with('/') {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(file) = StaticAssets::get(&path) {
        let mime = crate::assets::content_type(&path);
        let body: Body = Body::from(file.data.into_owned());
        let mut res = (StatusCode::OK, body).into_response();
        res.headers_mut()
            .insert(header::CONTENT_TYPE, HeaderValue::from_static(mime));
        res.headers_mut()
            .insert(header::CACHE_CONTROL, HeaderValue::from_static(IMMUTABLE));
        return res;
    }

    // Fallback: baca dari filesystem disk hanya di dalam root app/static
    let base = match tokio::fs::canonicalize("app/static").await {
        Ok(b) => b,
        Err(_) => return StatusCode::NOT_FOUND.into_response(),
    };
    let candidate = base.join(&path);
    let Ok(resolved) = tokio::fs::canonicalize(&candidate).await else {
        return StatusCode::NOT_FOUND.into_response();
    };
    if !resolved.starts_with(&base) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Ok(bytes) = tokio::fs::read(&resolved).await {
        let mime = crate::assets::content_type(&path);
        let body: Body = Body::from(bytes);
        let mut res = (StatusCode::OK, body).into_response();
        res.headers_mut()
            .insert(header::CONTENT_TYPE, HeaderValue::from_static(mime));
        return res;
    }

    StatusCode::NOT_FOUND.into_response()
}
