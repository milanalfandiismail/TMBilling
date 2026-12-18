use serde_json::{json, Value};

use super::common::{galat, salah, Hasil};
use crate::repositories::maintenance as repo;
use crate::state::AppState;
use crate::utils::validators;

pub async fn list(st: &AppState, q: &Value) -> Hasil<Value> {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let status = q
        .get("status")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty());
    let pc_id = q.get("pc_id").and_then(|v| v.as_i64());
    let grup = q
        .get("grup")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty());
    let limit = match q.get("limit") {
        Some(v) => validators::int_opt(Some(v), 1, 500, "Limit tiket").map_err(salah)?,
        None => 50,
    };
    let tiket = repo::list(&st.pool, status, pc_id, grup, limit)
        .await
        .map_err(galat)?;
    Ok(json!({ "tickets": tiket.iter().map(|t| t.to_json(&tz)).collect::<Vec<_>>() }))
}
