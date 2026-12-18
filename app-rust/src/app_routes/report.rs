//! Route laporan, struk, dan audit log.

use crate::routes::report::report_routes;
use crate::state::AppState;
use axum::routing::{get, post};
use axum::Router;
use std::sync::Arc;

/// Laporan, struk, audit log (18 handler).
pub(crate) fn report_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route(
            "/api/v1/kasir/report/laporan/billing",
            get(report_routes::laporan),
        )
        .route(
            "/api/v1/kasir/report/laporan/kantin",
            get(report_routes::laporan_kantin),
        )
        .route(
            "/api/v1/kasir/report/laporan-harian",
            get(report_routes::laporan_harian),
        )
        .route(
            "/api/v1/kasir/report/tanggal",
            get(report_routes::tanggal_list),
        )
        .route(
            "/api/v1/kasir/report/kasir-list",
            get(report_routes::kasir_list),
        )
        .route(
            "/api/v1/kasir/report/struk/menu/{id}",
            get(report_routes::struk_menu),
        )
        .route(
            "/api/v1/kasir/report/struk/{identifier}",
            get(report_routes::struk),
        )
        .route("/api/v1/kasir/report/log", get(report_routes::get_logs))
        .route(
            "/api/v1/kasir/report/log/clear",
            post(report_routes::clear_logs),
        )
        .route(
            "/api/v1/kasir/report/log/export",
            get(report_routes::export_logs),
        )
        .route(
            "/api/v1/kasir/report/blackout-log",
            get(report_routes::blackout_log),
        )
        .route(
            "/api/v1/kasir/report/transaksi/clear",
            post(report_routes::clear_transactions),
        )
        .route(
            "/api/v1/kasir/report/transaksi/by-date/{tanggal}",
            axum::routing::delete(report_routes::clear_date_transactions),
        )
        .route(
            "/api/v1/kasir/report/transaksi/{id}",
            axum::routing::delete(report_routes::delete_transaction),
        )
        .route(
            "/api/v1/kasir/report/export/billing",
            get(report_routes::export_billing),
        )
        .route(
            "/api/v1/kasir/report/export/billing-csv",
            get(report_routes::export_billing_csv),
        )
        .route(
            "/api/v1/kasir/report/export/kantin",
            get(report_routes::export_kantin),
        )
        .route(
            "/api/v1/kasir/report/export/kantin-csv",
            get(report_routes::export_kantin_csv),
        )
        .route(
            "/api/v1/kasir/report/export/pnl",
            get(report_routes::export_pnl),
        )
        .route(
            "/api/v1/kasir/report/export/audit-pdf",
            get(report_routes::export_audit_pdf),
        )
}
