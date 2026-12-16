//! Route dashboard, arsip, turnamen, dan maintenance.

use crate::routes::arsip::arsip_routes;
use crate::routes::dashboard::dashboard_routes;
use crate::routes::maintenance::maintenance_routes;
use crate::routes::tournament::tournament_routes;
use crate::state::AppState;
use axum::routing::{get, post, put};
use axum::Router;
use std::sync::Arc;

pub(crate) fn konten_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/v1/kasir/dashboard/pc", get(dashboard_routes::pc_list))
        .route(
            "/api/v1/kasir/dashboard/server-metrics",
            get(dashboard_routes::server_metrics),
        )
        .route(
            "/api/v1/kasir/dashboard/analytics",
            get(dashboard_routes::analytics),
        )
        .route("/api/v1/kasir/arsip", get(arsip_routes::index))
        .route("/api/v1/kasir/arsip/", get(arsip_routes::index))
        .route(
            "/api/v1/kasir/tournament",
            get(tournament_routes::list).post(tournament_routes::create),
        )
        .route(
            "/api/v1/kasir/tournament/",
            get(tournament_routes::list).post(tournament_routes::create),
        )
        .route(
            "/api/v1/kasir/tournament/{id}",
            get(tournament_routes::detail).delete(tournament_routes::delete),
        )
        .route(
            "/api/v1/kasir/tournament/match/{id}/skor",
            post(tournament_routes::update_skor),
        )
        .route(
            "/api/v1/kasir/tournament/{id}/swiss/next",
            post(tournament_routes::next_swiss),
        )
        .route(
            "/api/v1/kasir/tournament/stage/{id}/finish",
            post(tournament_routes::finish_stage),
        )
        .route(
            "/api/v1/kasir/maintenance/create",
            post(maintenance_routes::create),
        )
        .route(
            "/api/v1/kasir/maintenance/list",
            get(maintenance_routes::list),
        )
        .route(
            "/api/v1/kasir/maintenance/{id}/status",
            put(maintenance_routes::update_status),
        )
        .route(
            "/api/v1/kasir/maintenance/report",
            get(maintenance_routes::report),
        )
        .route(
            "/api/v1/kasir/maintenance/export",
            get(maintenance_routes::export),
        )
        .route(
            "/api/v1/kasir/maintenance/{id}",
            axum::routing::delete(maintenance_routes::hapus),
        )
}
