use super::actions::ACTION_TO_CATEGORY;
use super::state::{log_path, tz_name, WRITE};
use crate::utils::time;
use serde_json::{json, Value};
use std::fs::{self, OpenOptions};
use std::io::Write;

/// Tulis satu entri audit. `category` kosong di-resolve dari tabel aksi.
pub fn audit(
    user: &str,
    action: &str,
    detail: &str,
    category: Option<&str>,
    ip_address: &str,
    browser_agent: &str,
) {
    write_entry(
        user,
        action,
        detail,
        category,
        ip_address,
        browser_agent,
        None,
    );
}

pub fn rec(user: &str, action: &str, detail: &str) {
    audit(user, action, detail, None, "", "");
}

pub fn audit_json(
    user: &str,
    action: &str,
    detail: &str,
    category: Option<&str>,
    ip_address: &str,
    browser_agent: &str,
    detail_json: Value,
) {
    write_entry(
        user,
        action,
        detail,
        category,
        ip_address,
        browser_agent,
        Some(detail_json),
    );
}

fn write_entry(
    user: &str,
    action: &str,
    detail: &str,
    category: Option<&str>,
    ip_address: &str,
    browser_agent: &str,
    detail_json: Option<Value>,
) {
    let category = category
        .filter(|c| !c.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| resolve_category(action).to_string());
    let entry = json!({
        "timestamp": time::format_local_now(tz_name()),
        "user": if user.is_empty() { "kasir" } else { user },
        "action": action,
        "detail": detail,
        "category": category,
        "ip_address": if ip_address.is_empty() { "-" } else { ip_address },
        "browser_agent": if browser_agent.is_empty() { "-" } else { browser_agent },
        "detail_json": detail_json,
    });
    let line = format!("{entry}\n");
    let path = log_path();
    let _guard = WRITE.lock().unwrap_or_else(|e| e.into_inner());
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    const MAX_LOG_BYTES: u64 = 5 * 1024 * 1024;
    if fs::metadata(&path).map(|m| m.len()).unwrap_or(0) + line.len() as u64 > MAX_LOG_BYTES {
        let arsip = path.with_extension("log.1");
        let _ = fs::remove_file(&arsip);
        let _ = fs::rename(&path, &arsip);
    }
    if let Ok(mut f) = OpenOptions::new().create(true).append(true).open(&path) {
        let _ = f.write_all(line.as_bytes());
    }
}

pub fn resolve_category(action: &str) -> &'static str {
    let upper = action.to_ascii_uppercase();
    ACTION_TO_CATEGORY
        .iter()
        .find(|(k, _)| *k == upper)
        .map(|(_, v)| *v)
        .unwrap_or("SYSTEM")
}
