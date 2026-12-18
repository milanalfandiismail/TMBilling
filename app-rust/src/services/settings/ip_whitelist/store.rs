use super::core::{is_ip_whitelisted, validate_entry};
use super::{ENABLED_KEY, WHITELIST_KEY};
use crate::services::settings::settings_service;
use crate::state::AppState;
use serde_json::json;

pub async fn is_enabled(st: &AppState) -> bool {
    settings_service::get_or(st, ENABLED_KEY, "true").await != "false"
}

pub async fn set_enabled(st: &AppState, enabled: bool) -> anyhow::Result<()> {
    settings_service::set(st, ENABLED_KEY, if enabled { "true" } else { "false" }).await
}

pub fn entries_from_raw(raw: &str) -> Vec<serde_json::Value> {
    serde_json::from_str::<Vec<serde_json::Value>>(raw).unwrap_or_default()
}

pub fn whitelisted_ips(entries: &[serde_json::Value]) -> Vec<String> {
    entries
        .iter()
        .filter_map(|e| e.get("ip").and_then(|v| v.as_str()).map(str::to_string))
        .collect()
}

pub async fn entries(st: &AppState) -> Vec<serde_json::Value> {
    entries_from_raw(&settings_service::get_or(st, WHITELIST_KEY, "[]").await)
}

pub async fn is_allowed(st: &AppState, ip: &str) -> bool {
    is_ip_whitelisted(&whitelisted_ips(&entries(st).await), ip)
}

pub async fn save_entries(st: &AppState, list: &[serde_json::Value]) -> anyhow::Result<()> {
    settings_service::set(st, WHITELIST_KEY, &serde_json::to_string(list)?).await
}

pub async fn add(st: &AppState, ip: &str, label: &str) -> Result<(), String> {
    let ip = validate_entry(ip)?;
    let mut list = entries(st).await;
    if list
        .iter()
        .any(|e| e.get("ip").and_then(|v| v.as_str()) == Some(ip.as_str()))
    {
        return Err("IP sudah ada di whitelist".into());
    }
    list.push(json!({
        "ip": ip,
        "label": label.trim(),
        "added_at": crate::utils::time::now_utc().to_rfc3339(),
    }));
    save_entries(st, &list).await.map_err(|e| e.to_string())
}

pub async fn remove(st: &AppState, ip: &str) -> Result<bool, String> {
    let mut list = entries(st).await;
    let before = list.len();
    list.retain(|e| e.get("ip").and_then(|v| v.as_str()) != Some(ip));
    if list.len() == before {
        return Ok(false);
    }
    save_entries(st, &list).await.map_err(|e| e.to_string())?;
    Ok(true)
}
