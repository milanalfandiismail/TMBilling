//! Route autentikasi kasir, user, settings, update client, dan laporan CSP.

use crate::routes::auth::{auth_kasir, auth_kasir_admin};
use crate::routes::csp;
use crate::routes::settings::{client_update_routes, settings_routes};
use crate::routes::user::user_routes;
use crate::state::AppState;
use axum::extract::DefaultBodyLimit;
use axum::routing::{get, post, put};
use axum::Router;
use std::sync::Arc;

pub(super) fn kasir_auth_user_settings_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/v1/kasir/auth/login", post(auth_kasir::login))
        .route("/api/v1/kasir/auth/logout", post(auth_kasir::logout))
        .route("/api/v1/kasir/auth/check", get(auth_kasir::check))
        .route(
            "/api/v1/kasir/auth/admin-check",
            post(auth_kasir_admin::admin_check),
        )
        .route(
            "/api/v1/kasir/user",
            get(user_routes::list).post(user_routes::create),
        )
        .route(
            "/api/v1/kasir/user/",
            get(user_routes::list).post(user_routes::create),
        )
        .route(
            "/api/v1/kasir/user/{id}",
            get(user_routes::get_one)
                .put(user_routes::update)
                .delete(user_routes::delete),
        )
        .route(
            "/api/v1/kasir/user/{id}/archive",
            post(user_routes::archive),
        )
        .route(
            "/api/v1/kasir/user/{id}/restore",
            post(user_routes::restore),
        )
        .route(
            "/api/v1/kasir/user/{id}/reset-kuota",
            post(user_routes::reset_kuota),
        )
        .route("/api/v1/kasir/settings", get(settings_routes::get_all))
        .route("/api/v1/kasir/settings/", get(settings_routes::get_all))
        .route(
            "/api/v1/kasir/settings/auto-shutdown",
            put(settings_routes::auto_shutdown),
        )
        .route(
            "/api/v1/kasir/settings/client-polling-interval",
            put(settings_routes::client_polling_interval),
        )
        .route(
            "/api/v1/kasir/settings/apikey",
            put(settings_routes::apikey),
        )
        .route(
            "/api/v1/kasir/settings/timezone",
            put(settings_routes::timezone),
        )
        .route(
            "/api/v1/kasir/settings/ip-whitelist/regenerate-token",
            post(settings_routes::regenerate_token),
        )
        .route(
            "/api/v1/kasir/settings/{key}",
            get(settings_routes::get_one).put(settings_routes::put_one),
        )
        .route(
            "/api/v1/kasir/settings/client-update",
            get(client_update_routes::get_info).delete(client_update_routes::delete_package),
        )
        .route(
            "/api/v1/kasir/settings/client-update/upload",
            post(client_update_routes::upload_package)
                .layer(DefaultBodyLimit::max(256 * 1024 * 1024)),
        )
        .route(
            "/api/v1/kasir/settings/client-update/broadcast",
            post(client_update_routes::broadcast_update),
        )
        .route("/api/v1/kasir/security/csp-report", get(csp::ringkasan))
}
