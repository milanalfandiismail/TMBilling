use serde_json::Value;

pub(super) const CASHIER_SAFE_SETTINGS: [&str; 1] = ["payment_methods"];
pub(super) const GENERIC_PREFIXES: [&str; 7] = [
    "warnet_",
    "backup_",
    "tv_",
    "qris_",
    "mikrotik_",
    "screenshot_",
    "ip_whitelist",
];
pub(super) const GENERIC_KEYS: [&str; 1] = ["payment_methods"];

pub(super) fn audit(user: &str, action: &str, detail: &str, extra: Option<Value>) {
    match extra {
        Some(value) => crate::utils::logger::audit_json(user, action, detail, None, "", "", value),
        None => crate::utils::logger::audit(user, action, detail, None, "", ""),
    }
}
