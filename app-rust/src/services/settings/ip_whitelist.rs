//! IP whitelist: entri CIDR, bypass token bersesi, dan seed default first-run.

mod core;
mod store;
mod tokens;

#[cfg(test)]
mod tests;

pub const ENABLED_KEY: &str = "ip_whitelist_enabled";
pub const WHITELIST_KEY: &str = "ip_whitelist";
pub const TOKEN_KEY: &str = "ip_whitelist_token";
pub const TOKEN_VERSION_KEY: &str = "ip_whitelist_token_version";
pub const PUBLIC_URL_KEY: &str = "app_public_url";
pub const SESSION_FLAG_KEY: &str = "ip_wh_authenticated";

pub use core::{is_ip_whitelisted, is_session_token_valid, validate_entry};
pub use store::{
    add, entries, entries_from_raw, is_allowed, is_enabled, remove, save_entries, set_enabled,
    whitelisted_ips,
};
pub use tokens::{regenerate_token, seed_defaults, token, token_masked, token_version};
