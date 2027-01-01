use super::token::{constant_time_eq, mac};
use crate::config::Config;
use crate::models::user::User;
use crate::state::AppState;
use crate::utils::http;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use serde::{Deserialize, Serialize};

pub const COOKIE: &str = "tm_session";
pub const SESSION_TTL_SECONDS: i64 = 86_400;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SessionData {
    pub uid: i64,
    pub uname: String,
    pub role: String,
    pub nama: Option<String>,
    pub exp: i64,
    /// Bypass IP whitelist lewat `?token=` (setara `ip_wh_authenticated`).
    #[serde(default)]
    pub ipwh: bool,
    #[serde(default)]
    pub ipwhv: u32,
}

pub fn encode(cfg: &Config, data: &SessionData) -> String {
    let payload = URL_SAFE_NO_PAD.encode(serde_json::to_vec(data).unwrap_or_default());
    let sig = mac(cfg, &payload);
    format!("{payload}.{sig}")
}

pub fn decode(cfg: &Config, raw: &str) -> Option<SessionData> {
    let (payload, sig) = raw.split_once('.')?;
    let expected = mac(cfg, payload);
    if !constant_time_eq(expected.as_bytes(), sig.as_bytes()) {
        return None;
    }
    let bytes = URL_SAFE_NO_PAD.decode(payload).ok()?;
    let data: SessionData = serde_json::from_slice(&bytes).ok()?;
    if data.exp < chrono::Utc::now().timestamp() {
        return None;
    }
    Some(data)
}

pub(crate) fn retain_recent_revocations(
    map: &mut std::collections::HashMap<i64, i64>,
    now: i64,
) {
    map.retain(|_, cutoff| *cutoff >= now - SESSION_TTL_SECONDS);
}

pub fn prune_revoked_before(state: &AppState, now: i64) {
    if let Ok(mut m) = state.revoked_before.lock() {
        retain_recent_revocations(&mut m, now);
    }
}

pub fn is_revoked(state: &AppState, data: &SessionData) -> bool {
    let issued_at = data.exp - SESSION_TTL_SECONDS;
    state
        .revoked_before
        .lock()
        .ok()
        .and_then(|m| m.get(&data.uid).copied())
        .is_some_and(|cutoff| issued_at <= cutoff)
}

/// Mencabut sesi lama tanpa mematikan sesi yang baru diterbitkan pada detik yang sama.
pub async fn revoke_user_kecuali_baru(state: &AppState, uid: i64) {
    let cutoff = chrono::Utc::now().timestamp() - 1;
    if let Ok(mut m) = state.revoked_before.lock() {
        m.insert(uid, cutoff);
    }
    let _ = sqlx::query("UPDATE user SET sesi_revoked_sebelum = ? WHERE id = ?")
        .bind(cutoff)
        .bind(uid)
        .execute(&state.pool)
        .await;
}

pub async fn revoke_user(state: &AppState, uid: i64) {
    let cutoff = chrono::Utc::now().timestamp();
    if let Ok(mut m) = state.revoked_before.lock() {
        m.insert(uid, cutoff);
    }
    let _ = sqlx::query("UPDATE user SET sesi_revoked_sebelum = ? WHERE id = ?")
        .bind(cutoff)
        .bind(uid)
        .execute(&state.pool)
        .await;
}

pub fn session_cookie(cfg: &Config, data: &SessionData) -> String {
    format!(
        "{COOKIE}={}; Path=/; HttpOnly; SameSite=Strict; Max-Age={SESSION_TTL_SECONDS}{}",
        encode(cfg, data),
        if cfg.cookie_secure { "; Secure" } else { "" }
    )
}

/// Menghapus seluruh isi sesi (setara `session.clear()` Flask).
pub fn clear_session_cookie(cfg: &Config) -> String {
    format!(
        "{COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0{}",
        if cfg.cookie_secure { "; Secure" } else { "" }
    )
}

pub fn extract_session(cfg: &Config, headers: &axum::http::HeaderMap) -> Option<SessionData> {
    let raw = http::cookie(headers, COOKIE)?;
    decode(cfg, &raw)
}

pub fn build_session(user: &User) -> SessionData {
    SessionData {
        uid: user.id,
        uname: user.username.clone(),
        role: user.role().to_string(),
        nama: user.nama_lengkap.clone(),
        exp: chrono::Utc::now().timestamp() + SESSION_TTL_SECONDS,
        ipwh: false,
        ipwhv: 0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    #[test]
    fn retain_recent_revocations_membuang_cutoff_lama() {
        let now = 100_000;
        let mut map = HashMap::new();
        map.insert(1, now - SESSION_TTL_SECONDS - 1);
        map.insert(2, now - SESSION_TTL_SECONDS + 1);
        retain_recent_revocations(&mut map, now);
        assert!(!map.contains_key(&1));
        assert!(map.contains_key(&2));
    }

    #[test]
    fn retain_recent_revocations_menyimpan_batas_tepat() {
        let now = 1_000_000;
        let mut map = std::collections::HashMap::from([
            (1, now - SESSION_TTL_SECONDS),
            (2, now - SESSION_TTL_SECONDS - 1),
        ]);
        retain_recent_revocations(&mut map, now);
        assert!(map.contains_key(&1), "cutoff tepat di batas harus dipertahankan");
        assert!(!map.contains_key(&2), "cutoff sebelum batas harus dibuang");
    }
}
