use crate::config::Config;
use hmac::{Hmac, Mac};
use sha2::Sha256;

pub(super) fn mac(cfg: &Config, payload: &str) -> String {
    let mut h =
        <Hmac<Sha256> as Mac>::new_from_slice(cfg.secret_key.as_bytes()).expect("kunci HMAC");
    h.update(payload.as_bytes());
    hex::encode(h.finalize().into_bytes())
}

pub(super) fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}
