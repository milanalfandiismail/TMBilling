//! Penjaga permintaan duplikat untuk jalur uang.
//! Mendukung persistensi opsional ke berkas JSON lintas restart server.

use crate::utils::constants::{IDEMPOTENCY_MAX_KEYS, IDEMPOTENCY_TTL_SECONDS};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

static PERSIST_PATH: OnceLock<PathBuf> = OnceLock::new();

pub fn init_persistence(dir: &Path) {
    let _ = PERSIST_PATH.set(dir.join("idempotency.json"));
}

fn now_epoch() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn load_persisted() -> HashMap<String, Instant> {
    let mut out = HashMap::new();
    let Some(path) = PERSIST_PATH.get() else {
        return out;
    };
    let Ok(raw) = std::fs::read_to_string(path) else {
        return out;
    };
    let Ok(saved) = serde_json::from_str::<HashMap<String, u64>>(&raw) else {
        return out;
    };
    let now_s = now_epoch();
    let now_i = Instant::now();
    for (k, ts) in saved {
        let age = now_s.saturating_sub(ts);
        if age <= IDEMPOTENCY_TTL_SECONDS {
            out.insert(k, now_i - Duration::from_secs(age));
        }
    }
    out
}

fn save_persisted(map: &HashMap<String, Instant>, now_i: Instant) {
    let Some(path) = PERSIST_PATH.get() else {
        return;
    };
    let now_s = now_epoch();
    let mut dto: HashMap<&str, u64> = HashMap::new();
    for (k, ts) in map {
        let age = now_i.saturating_duration_since(*ts).as_secs();
        if age <= IDEMPOTENCY_TTL_SECONDS {
            dto.insert(k.as_str(), now_s.saturating_sub(age));
        }
    }
    if let Ok(json) = serde_json::to_string(&dto) {
        let _ = std::fs::write(path, json);
    }
}

fn seen() -> &'static Mutex<HashMap<String, Instant>> {
    static SEEN: OnceLock<Mutex<HashMap<String, Instant>>> = OnceLock::new();
    SEEN.get_or_init(|| Mutex::new(load_persisted()))
}

/// `true` bila kunci baru, `false` bila sudah dipakai dalam TTL. Kunci kosong selalu `true`.
pub fn claim(key: &str) -> bool {
    if key.is_empty() {
        return true;
    }
    let now = Instant::now();
    let ttl = Duration::from_secs(IDEMPOTENCY_TTL_SECONDS);
    let mut map = seen().lock().unwrap_or_else(|e| e.into_inner());
    map.retain(|_, ts| now.duration_since(*ts) <= ttl);
    if map.len() > IDEMPOTENCY_MAX_KEYS {
        map.clear();
    }
    match map.get(key) {
        Some(_) => false,
        None => {
            map.insert(key.to_string(), now);
            save_persisted(&map, now);
            true
        }
    }
}

/// Lepaskan kunci agar percobaan ulang tidak diblokir setelah request gagal.
pub fn release(key: &str) {
    if !key.is_empty() {
        let mut map = seen().lock().unwrap_or_else(|e| e.into_inner());
        map.remove(key);
        save_persisted(&map, Instant::now());
    }
}

/// Kosongkan semua kunci. Dipakai tes.
pub fn reset() {
    let mut map = seen().lock().unwrap_or_else(|e| e.into_inner());
    map.clear();
    save_persisted(&map, Instant::now());
}

/// Guard RAII untuk idempotensi.
/// Menahan kunci saat `acquire()`. Jika dibatalkan atau drop sebelum `commit()`,
/// kunci otomatis dilepas sehingga client bisa mencoba ulang.
pub struct IdempotencyGuard(Option<String>);

impl IdempotencyGuard {
    pub fn acquire(key: Option<&str>) -> Result<Self, String> {
        let k = key.unwrap_or("").trim();
        if k.is_empty() {
            return Ok(Self(None));
        }
        if !claim(k) {
            return Err("Permintaan ini sudah diproses".into());
        }
        Ok(Self(Some(k.to_string())))
    }

    pub fn commit(mut self) {
        self.0 = None;
    }
}

impl Drop for IdempotencyGuard {
    fn drop(&mut self) {
        if let Some(k) = self.0.take() {
            release(&k);
        }
    }
}
