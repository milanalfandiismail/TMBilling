//! Router aplikasi: aset embed, health publik, dan guard whitelist.

use crate::routes::client::client_routes;
use crate::routes::csp;
use crate::routes::hardware::uptime_routes;
use crate::routes::mikrotik::mikrotik_routes;
use crate::routes::monitor::monitor_routes;
use crate::routes::pages;
use crate::routes::public::member_portal;
use crate::routes::public::tv_public_routes;
use crate::routes::server_monitor::server_monitor_routes;
use crate::routes::vnc::vnc_routes;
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
        .route("/api/v1/public/auth/login", post(crate::routes::public::client_auth::login))
        .route("/api/v1/public/auth/logout", post(member_portal::logout))
        .route("/api/v1/public/auth/status", post(member_portal::status))
}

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

pub(crate) fn kasir_monitor_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/v1/kasir/monitor/all", get(monitor_routes::all))
        .route(
            "/api/v1/kasir/monitor/hardware/{pc_id}",
            get(monitor_routes::one),
        )
        .route(
            "/api/v1/kasir/monitor/{hardware_id}",
            axum::routing::delete(monitor_routes::hapus),
        )
        .route(
            "/api/v1/kasir/monitor/processes/{pc_id}",
            get(monitor_routes::proses),
        )
        .route(
            "/api/v1/kasir/monitor/processes/{pc_id}/trigger",
            post(monitor_routes::trigger_proses),
        )
        .route(
            "/api/v1/kasir/monitor/processes/{pc_id}/kill",
            post(monitor_routes::kill_proses),
        )
        .route(
            "/api/v1/kasir/monitor/register/{pc_id}",
            post(monitor_routes::baseline),
        )
        .route(
            "/api/v1/kasir/monitor/screenshot/trigger/{pc_id}",
            post(monitor_routes::screenshot_trigger),
        )
        .route(
            "/api/v1/kasir/monitor/screenshot/status/{pc_id}",
            get(monitor_routes::screenshot_status),
        )
        .route(
            "/api/v1/kasir/monitor/screenshot/image/{pc_id}",
            get(monitor_routes::screenshot_image),
        )
        .route(
            "/api/v1/kasir/monitor/screenshot/all",
            get(monitor_routes::screenshot_all),
        )
        .route(
            "/api/v1/kasir/monitor/remote/{pc_id}/afk-lock",
            post(monitor_routes::remote_afk_lock),
        )
        .route(
            "/api/v1/kasir/monitor/remote/{pc_id}/afk-unlock",
            post(monitor_routes::remote_afk_unlock),
        )
        .route(
            "/api/v1/kasir/monitor/remote/batch",
            post(monitor_routes::remote_batch),
        )
        .route(
            "/api/v1/kasir/monitor/remote/{pc_id}/{action}",
            post(monitor_routes::remote_action),
        )
        .route("/api/v1/kasir/vnc/status", get(vnc_routes::status))
        .route("/api/v1/kasir/vnc/start", post(vnc_routes::start))
        .route(
            "/api/v1/kasir/vnc/client/{pc_id}/start",
            post(vnc_routes::client_start),
        )
        .route(
            "/api/v1/kasir/vnc/client/{pc_id}/stop",
            post(vnc_routes::client_stop),
        )
        .route(
            "/api/v1/kasir/vnc/client/{pc_id}/status",
            get(vnc_routes::client_status),
        )
        .route(
            "/api/v1/kasir/monitor/vnc_client/{pc_id}/start",
            post(vnc_routes::client_start),
        )
        .route(
            "/api/v1/kasir/monitor/vnc_client/{pc_id}/stop",
            post(vnc_routes::client_stop),
        )
        .route(
            "/api/v1/kasir/monitor/vnc_client/{pc_id}/status",
            get(vnc_routes::client_status),
        )
        .route(
            "/api/v1/kasir/mikrotik/config",
            get(mikrotik_routes::get_config).post(mikrotik_routes::save_config),
        )
        .route("/api/v1/kasir/mikrotik/test", post(mikrotik_routes::test))
        .route(
            "/api/v1/kasir/mikrotik/sync_all",
            post(mikrotik_routes::sync_all),
        )
        .route(
            "/api/v1/kasir/server-monitor",
            get(server_monitor_routes::metrics),
        )
        .route(
            "/api/v1/kasir/server-monitor/lhm/start",
            post(server_monitor_routes::lhm_start),
        )
        .route(
            "/api/v1/kasir/server-monitor/lhm/stop",
            post(server_monitor_routes::lhm_stop),
        )
        .route(
            "/api/v1/kasir/server-monitor/lhm/status",
            get(server_monitor_routes::lhm_status),
        )
        .route("/api/v1/kasir/uptime/daily", get(uptime_routes::daily))
        .route("/api/v1/kasir/uptime/range", get(uptime_routes::range))
}

pub(crate) fn client_api_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/v1/public/tv/data", get(tv_public_routes::data))
        .route("/api/v1/public/monitor/", post(monitor_routes::receive))
        .route("/api/v1/public/monitor", post(monitor_routes::receive))
        .route(
            "/api/v1/public/monitor/screenshot/upload",
            post(monitor_routes::screenshot_upload),
        )
        .route(
            "/api/v1/public/client/screenshot/upload",
            post(monitor_routes::screenshot_upload),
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

