//! Helper umum layanan menu.

use crate::models::menu::MenuItem;
use crate::repositories::menu as repo;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::time;

pub async fn tz_name(st: &AppState) -> String {
    settings_service::get_or(st, "timezone", time::DEFAULT_TZ).await
}

pub(super) async fn menu_aktif(st: &AppState, id: i64) -> Result<MenuItem, String> {
    repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())
}
