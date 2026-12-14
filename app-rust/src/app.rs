//! Router aplikasi: aset embed, health publik, dan guard whitelist.

use crate::assets::StaticAssets;
use crate::middleware::{csrf, security, whitelist};
use crate::routes::auth::auth_kasir;
use crate::routes::pages;
use crate::routes::public::health;
use crate::state::AppState;
use axum::body::Body;
use axum::extract::Path;
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use axum::Router;
use std::sync::Arc;

const IMMUTABLE: &str = "public, max-age=31536000, immutable";


#[path = "app_routes.rs"]
mod app_routes;

pub fn router(state: Arc<AppState>) -> Router {
    let guarded = Router::new()
        .route("/kasir/", get(pages::kasir_index))
        .route("/kasir", get(pages::kasir_index))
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
        
        .route("/api/health", get(health::health))
        .route("/api/v1/public/health", get(health::health))
        .merge(app_routes::client_api_routes())
        .merge(app_routes::publik_routes())
        .merge(app_routes::member_routes(state.clone()))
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