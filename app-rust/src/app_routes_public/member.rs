//! Route portal member dengan guard CSRF.

use crate::routes::pages;
use crate::routes::public::member_portal;
use crate::state::AppState;
use axum::routing::{get, post};
use axum::Router;
use std::sync::Arc;

/// Rute portal member: seluruh mutasi wajib lolos CSRF double-submit.
pub(crate) fn member_routes(state: Arc<AppState>) -> Router<Arc<AppState>> {
    Router::new()
        .route("/member", get(pages::member_login))
        .route(
            "/member/login",
            get(pages::member_login).post(member_portal::login),
        )
        .route("/member/dashboard", get(pages::member_dashboard))
        .route("/member/logout", post(member_portal::logout))
        .route(
            "/member/profile/update",
            post(member_portal::profile_update),
        )
        .route("/api/v1/public/member/history", get(member_portal::history))
        .layer(axum::middleware::from_fn_with_state(
            state,
            crate::middleware::csrf::guard,
        ))
}
