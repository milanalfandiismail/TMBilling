use crate::models::user::User;
use crate::repositories::user as user_repo;
use crate::state::AppState;
use crate::utils::time;
use anyhow::Result;
use serde_json::Value;

pub(super) fn str_field<'a>(data: &'a Value, key: &str) -> &'a str {
    data.get(key).and_then(|v| v.as_str()).unwrap_or("")
}

pub(super) fn bool_field(data: &Value, key: &str, default: bool) -> bool {
    match data.get(key) {
        Some(Value::Bool(b)) => *b,
        Some(Value::String(s)) => s.to_lowercase() == "true",
        Some(Value::Null) | None => default,
        Some(other) => other.to_string().to_lowercase() == "true",
    }
}

pub(super) fn month_now(tz: &str) -> String {
    time::now_local(tz).format("%Y-%m").to_string()
}

pub async fn list(state: &AppState, aktif_only: bool) -> Result<Vec<Value>> {
    Ok(user_repo::get_all(&state.pool, aktif_only)
        .await?
        .iter()
        .map(User::to_json)
        .collect())
}

pub async fn get(state: &AppState, id: i64) -> Result<Value, String> {
    let user = user_repo::get_by_id(&state.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    match user {
        Some(u) => Ok(u.to_json()),
        None => Err("User tidak ditemukan".into()),
    }
}
