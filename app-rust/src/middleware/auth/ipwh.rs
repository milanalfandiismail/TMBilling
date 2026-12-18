use super::token::{constant_time_eq, mac};
use crate::config::Config;

/// Cookie `ipwh_t`: bukti token whitelist masih berlaku. TTL pendek (30 menit)
/// terpisah dari sesi 24 jam, sehingga token bocor tidak memberi akses sehari.
pub const IPWH_COOKIE: &str = "ipwh_t";
pub const IPWH_TTL_SECONDS: i64 = 1_800;

pub fn ip_wh_cookie(cfg: &Config, version: u32) -> String {
    let exp = chrono::Utc::now().timestamp() + IPWH_TTL_SECONDS;
    let payload = format!("{version}:{exp}");
    let sig = mac(cfg, &payload);
    format!(
        "{IPWH_COOKIE}={payload}.{sig}; Path=/; HttpOnly; SameSite=Strict; Max-Age={IPWH_TTL_SECONDS}{}", if cfg.cookie_secure { "; Secure" } else { "" }
    )
}

pub fn ip_wh_valid(cfg: &Config, raw: &str, version: u32) -> bool {
    let Some((payload, sig)) = raw.split_once('.') else {
        return false;
    };
    if !constant_time_eq(mac(cfg, payload).as_bytes(), sig.as_bytes()) {
        return false;
    }
    let Some((v, exp)) = payload.split_once(':') else {
        return false;
    };
    let (Ok(v), Ok(exp)) = (v.parse::<u32>(), exp.parse::<i64>()) else {
        return false;
    };
    v == version && exp >= chrono::Utc::now().timestamp()
}
