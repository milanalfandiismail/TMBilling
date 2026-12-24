use crate::models::pc::{Pc, SesiRingkas};
use crate::repositories::{grup as grup_repo, pc as pc_repo};
use crate::state::AppState;
use crate::utils::helpers;
use serde_json::Value;
use std::collections::HashMap;

async fn grup_id_dari(st: &AppState, raw: Option<&str>) -> Result<Option<i64>, String> {
    let Some(raw) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    if let Ok(id) = raw.parse::<i64>() {
        return Ok(Some(id));
    }
    Ok(grup_repo::find_by_nama(&st.pool, raw)
        .await
        .map_err(|e| e.to_string())?
        .map(|g| g.id))
}

pub fn screenshot_time_tz(st: &AppState, kode: &str, tz_name: &str) -> Option<String> {
    let path = st
        .cfg
        .root
        .join("instance/uploads/screenshots")
        .join(format!("{kode}.png"));
    let meta = std::fs::metadata(&path).ok()?;
    let modified = meta.modified().ok()?;
    let dt: chrono::DateTime<chrono::Utc> = modified.into();
    let tz = crate::utils::time::tz(tz_name);
    Some(
        dt.with_timezone(&tz)
            .format("%d/%m/%Y %H:%M:%S")
            .to_string(),
    )
}

pub async fn screenshot_time(st: &AppState, kode: &str) -> Option<String> {
    let tz_name = crate::services::settings::settings_service::active_timezone(st).await;
    screenshot_time_tz(st, kode, &tz_name)
}

pub async fn get_all(
    st: &AppState,
    aktif_only: bool,
    grup_raw: Option<&str>,
    search: Option<&str>,
) -> Result<(Vec<Pc>, HashMap<i64, SesiRingkas>), String> {
    let grup_id = grup_id_dari(st, grup_raw).await?;
    let mut rows = pc_repo::get_all(&st.pool, aktif_only, grup_id, search)
        .await
        .map_err(|e| e.to_string())?;
    rows.sort_by(|a, b| {
        (a.grup_id.unwrap_or(0), helpers::natural_sort_key(&a.kode))
            .cmp(&(b.grup_id.unwrap_or(0), helpers::natural_sort_key(&b.kode)))
    });
    let sesi = pc_repo::sesi_map(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok((rows, sesi))
}

pub async fn get_by_id(st: &AppState, id: i64) -> Result<Option<Pc>, String> {
    pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())
}

pub async fn json_pc(st: &AppState, pc: &Pc, sesi: Option<&SesiRingkas>) -> Value {
    pc.to_json(sesi, screenshot_time(st, &pc.kode).await)
}
