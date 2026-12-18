use super::probe::{parse_version, release, server_asset};
use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::{json, Value};
use std::sync::Arc;

pub async fn status(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let revisi: Option<(String,)> = sqlx::query_as("SELECT version_num FROM alembic_version")
        .fetch_optional(&st.pool)
        .await
        .ok()
        .flatten();
    let sesi_aktif = crate::repositories::sesi::count_aktif(&st.pool)
        .await
        .unwrap_or(0);
    let lengkap = revisi.map(|r| r.0).unwrap_or_default();
    let current = lengkap.chars().take(8).collect::<String>();
    let head = crate::db::migrate::HEAD_REVISION
        .chars()
        .take(8)
        .collect::<String>();
    let sesuai = !current.is_empty() && current == head;
    http::json(
        200,
        json!({
            "success": true,
            "app_version": st.cfg.version,
            "version_tag": st.cfg.version_tag(),
            "schema_revision": lengkap,
            "current": current,
            "head": head,
            "needs_upgrade": !sesuai,
            "history": [{
                "revision": head,
                "down_revision": Value::Null,
                "description": "Skema awal TMBilling 2.0.0",
                "is_current": sesuai,
                "is_head": true,
            }],
            "active_sessions": sesi_aktif,
            "db_path": st.cfg.db_path.to_string_lossy(),
        }),
    )
}

pub async fn check_github(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = match release().await {
        Ok(v) => v,
        Err(e) => return http::json(500, json!({"success": false, "error": e})),
    };
    let tag = data.get("tag_name").and_then(|v| v.as_str()).unwrap_or("");
    let current = st.cfg.version_tag();
    let is_newer = parse_version(tag) > parse_version(&current);
    let asset = server_asset(&data);
    let sesi_aktif = crate::repositories::sesi::count_aktif(&st.pool)
        .await
        .unwrap_or(0);
    http::json(
        200,
        json!({
            "success": true,
            "current_version": current,
            "latest_version": tag,
            "is_newer": is_newer,
            "release_name": data.get("name").and_then(|v| v.as_str()).unwrap_or(tag),
            "release_notes": data.get("body").and_then(|v| v.as_str()).unwrap_or(""),
            "published_at": data.get("published_at").and_then(|v| v.as_str()).unwrap_or(""),
            "asset_name": asset.as_ref().and_then(|a| a.get("name").cloned()),
            "asset_size": asset.as_ref().and_then(|a| a.get("size").cloned()).unwrap_or(json!(0)),
            "asset_url": asset.as_ref().and_then(|a| a.get("browser_download_url").cloned()),
            "active_sessions_count": sesi_aktif,
        }),
    )
}
