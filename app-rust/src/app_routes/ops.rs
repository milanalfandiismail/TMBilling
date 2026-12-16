//! Route backup, database, migrasi, jaringan, dan scheduler.

use crate::routes::backup::backup_routes;
use crate::routes::settings::{database_routes, migration_routes, network_routes};
use crate::state::AppState;
use axum::extract::DefaultBodyLimit;
use axum::routing::{get, post, put};
use axum::Router;
use std::sync::Arc;

pub(crate) fn ops_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/v1/kasir/backup/trigger", post(backup_routes::trigger))
        .route(
            "/api/v1/kasir/backup/manual/status",
            get(backup_routes::status),
        )
        .route(
            "/api/v1/kasir/backup/test-connection",
            post(backup_routes::test_connection),
        )
        .route("/api/v1/kasir/backup/list", get(backup_routes::list))
        .route(
            "/api/v1/kasir/backup/download/{filename}",
            get(backup_routes::download),
        )
        .route(
            "/api/v1/kasir/backup/delete/{filename}",
            axum::routing::delete(backup_routes::hapus),
        )
        .route(
            "/api/v1/kasir/settings/backup/manual",
            post(database_routes::manual_backup),
        )
        .route(
            "/api/v1/kasir/settings/backup/download",
            get(database_routes::download_db),
        )
        .route(
            "/api/v1/kasir/settings/qris",
            post(database_routes::upload_qris),
        )
        .route(
            "/api/v1/kasir/settings/uninstall-token/client",
            get(database_routes::uninstall_token_client),
        )
        .route(
            "/api/v1/kasir/settings/uninstall_token",
            put(database_routes::put_uninstall_token),
        )
        .route(
            "/api/v1/kasir/settings/database/stats",
            get(database_routes::database_stats),
        )
        .route(
            "/api/v1/kasir/settings/database/purge-and-vacuum",
            post(database_routes::purge_and_vacuum),
        )
        .route(
            "/api/v1/kasir/settings/database/import/preview",
            post(database_routes::import_preview).layer(DefaultBodyLimit::max(256 * 1024 * 1024)),
        )
        .route(
            "/api/v1/kasir/settings/database/import/apply",
            post(database_routes::import_apply),
        )
        .route(
            "/api/v1/kasir/settings/migration/status",
            get(migration_routes::status),
        )
        .route(
            "/api/v1/kasir/settings/migration/check_github",
            get(migration_routes::check_github),
        )
        .route(
            "/api/v1/kasir/settings/migration/update_github",
            post(migration_routes::update_github),
        )
        .route(
            "/api/v1/kasir/settings/migration/upload",
            post(migration_routes::upload).layer(DefaultBodyLimit::max(256 * 1024 * 1024)),
        )
        .route(
            "/api/v1/kasir/settings/ip-whitelist",
            get(network_routes::list_whitelist).post(network_routes::add_whitelist),
        )
        .route(
            "/api/v1/kasir/settings/ip-whitelist/{ip}",
            axum::routing::delete(network_routes::remove_whitelist),
        )
        .route(
            "/api/v1/kasir/settings/ip-whitelist/toggle",
            post(network_routes::toggle_whitelist),
        )
        .route(
            "/api/v1/kasir/settings/ip-whitelist/status",
            get(network_routes::whitelist_status),
        )
        .route(
            "/api/v1/kasir/settings/app-public-url",
            post(network_routes::set_app_public_url),
        )
        .route(
            "/api/v1/kasir/settings/cloudflare-tunnel/status",
            get(network_routes::tunnel_status),
        )
        .route(
            "/api/v1/kasir/settings/cloudflare-tunnel/save-token",
            post(network_routes::save_tunnel_token),
        )
        .route(
            "/api/v1/kasir/settings/cloudflare-tunnel/toggle",
            post(network_routes::toggle_tunnel),
        )
        .route(
            "/api/v1/kasir/settings/scheduler",
            put(database_routes::scheduler_update),
        )
        .route(
            "/api/v1/kasir/settings/scheduler/status",
            get(database_routes::scheduler_status),
        )
        .route(
            "/api/v1/kasir/settings/scheduler/restart",
            post(database_routes::scheduler_restart),
        )
        .route(
            "/api/v1/kasir/settings/uptime/flush",
            post(database_routes::uptime_flush),
        )
}
