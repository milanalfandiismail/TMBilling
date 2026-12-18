//! Router aplikasi: aset embed, health publik, dan guard whitelist.

use crate::state::AppState;
use axum::Router;
use std::sync::Arc;

#[path = "app_routes/auth_user_settings.rs"]
mod auth_user_settings;
#[path = "app_routes/kasir_ops.rs"]
mod kasir_ops;
#[path = "app_routes/konten.rs"]
mod konten;
#[path = "app_routes/master.rs"]
mod master;
#[path = "app_routes/ops.rs"]
mod ops;
#[path = "app_routes/report.rs"]
mod report;

use auth_user_settings::kasir_auth_user_settings_routes;
use kasir_ops::kasir_ops_routes;
pub(super) use konten::konten_routes;
use master::kasir_master_routes;
pub(super) use ops::ops_routes;
pub(super) use report::report_routes;

pub(super) fn kasir_routes() -> Router<Arc<AppState>> {
    Router::new()
        .merge(kasir_auth_user_settings_routes())
        .merge(kasir_master_routes())
        .merge(kasir_ops_routes())
}

#[path = "app_routes_public.rs"]
mod app_routes_public;
pub(super) use app_routes_public::{
    client_api_routes, kasir_monitor_routes, member_routes, publik_routes,
};
