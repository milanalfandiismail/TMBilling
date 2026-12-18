//! Route halaman publik dan autentikasi publik.

use crate::routes::csp;
use crate::routes::pages;
use crate::routes::public::member_portal;
use crate::state::AppState;
use axum::routing::{get, post};
use axum::Router;
use std::sync::Arc;

pub(crate) fn publik_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/", get(pages::landing))
        .route("/livepc", get(pages::livepc))
        .route("/paket", get(pages::paket))
        .route("/spesifikasi", get(pages::specs))
        .route("/games", get(pages::games))
        .route("/tv", get(pages::tv))
        .route("/api/v1/csp-report", post(csp::report))
        .route("/tv/static", get(pages::tv_static))
        .route("/tv-static", get(pages::tv_static))
        .route("/tv/dynamic", get(pages::tv))
        .route("/pc-status", get(pages::pc_status))
        .route(
            "/api/v1/public/auth/login",
            post(crate::routes::public::client_auth::login),
        )
        .route("/api/v1/public/auth/logout", post(member_portal::logout))
        .route("/api/v1/public/auth/status", post(member_portal::status))
}
