//! Pembatas login gagal per (IP, username) dan per IP, setara versi Python.
//! Mendukung persistensi opsional ke berkas JSON lintas restart server.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

pub const MAX_FAILURES: usize = 5;
pub const MAX_FAILURES_PER_IP: usize = 20;
pub const WINDOW: Duration = Duration::from_secs(300);

static PERSIST_PATH: OnceLock<PathBuf> = OnceLock::new();

pub fn init_persistence(dir: &Path) {
    let _ = PERSIST_PATH.set(dir.join("login_throttle.json"));
}

fn now_epoch() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn load_persisted() -> HashMap<String, Vec<Instant>> {
    let mut out = HashMap::new();
    let Some(path) = PERSIST_PATH.get() else {
        return out;
    };
    let Ok(raw) = std::fs::read_to_string(path) else {
        return out;
    };
    let Ok(saved) = serde_json::from_str::<HashMap<String, Vec<u64>>>(&raw) else {
        return out;
    };
    let now_s = now_epoch();
    let now_i = Instant::now();
    let win_s = WINDOW.as_secs();
    for (k, times) in saved {
        let valid: Vec<Instant> = times
            .into_iter()
            .filter_map(|t| {
                let age = now_s.saturating_sub(t);
                (age < win_s).then(|| now_i - Duration::from_secs(age))
            })
            .collect();
        if !valid.is_empty() {
            out.insert(k, valid);
        }
    }
    out
}

fn save_persisted(map: &HashMap<String, Vec<Instant>>, now_i: Instant) {
    let Some(path) = PERSIST_PATH.get() else {
        return;
    };
    let now_s = now_epoch();
    let mut dto: HashMap<&str, Vec<u64>> = HashMap::new();
    for (k, list) in map {
        let ts: Vec<u64> = list
            .iter()
            .filter_map(|t| {
                let age = now_i.saturating_duration_since(*t).as_secs();
                (age < WINDOW.as_secs()).then(|| now_s.saturating_sub(age))
            })
            .collect();
        if !ts.is_empty() {
            dto.insert(k.as_str(), ts);
        }
    }
    if let Ok(json) = serde_json::to_string(&dto) {
        let _ = std::fs::write(path, json);
    }
}

fn store() -> &'static Mutex<HashMap<String, Vec<Instant>>> {
    static STORE: OnceLock<Mutex<HashMap<String, Vec<Instant>>>> = OnceLock::new();
    STORE.get_or_init(|| Mutex::new(load_persisted()))
}

fn pair_key(ip: &str, username: &str) -> String {
    format!("{}\u{1}{}", ip.trim().to_lowercase(), username.trim().to_lowercase())
}

fn ip_key(ip: &str) -> String {
    format!("__ip__\u{1}{}", ip.trim().to_lowercase())
}

fn prune(map: &mut HashMap<String, Vec<Instant>>, key: &str, now: Instant) -> usize {
    match map.get_mut(key) {
        Some(list) => {
            list.retain(|t| now.duration_since(*t) < WINDOW);
            list.len()
        }
        None => 0,
    }
}

pub fn check(ip: &str, username: &str) -> bool {
    let now = Instant::now();
    let mut map = store().lock().unwrap_or_else(|e| e.into_inner());
    prune(&mut map, &pair_key(ip, username), now) >= MAX_FAILURES
        || prune(&mut map, &ip_key(ip), now) >= MAX_FAILURES_PER_IP
}

pub fn fail(ip: &str, username: &str) {
    let now = Instant::now();
    let mut map = store().lock().unwrap_or_else(|e| e.into_inner());
    // Prune per entri berdasarkan timestamp masing-masing, bukan `last()`.
    map.retain(|_, list| {
        list.retain(|t| now.duration_since(*t) < WINDOW);
        !list.is_empty()
    });
    map.entry(pair_key(ip, username)).or_default().push(now);
    map.entry(ip_key(ip)).or_default().push(now);
    save_persisted(&map, now);
}

pub fn ok(ip: &str, username: &str) {
    let now = Instant::now();
    let mut map = store().lock().unwrap_or_else(|e| e.into_inner());
    // Hanya pasangan (IP, user) yang sukses yang direset. Kuota per-IP dibiarkan
    // sampai jendela 300 detik habis supaya login sukses satu user tidak
    // membuka blokir user lain dari IP yang sama.
    map.remove(&pair_key(ip, username));
    save_persisted(&map, now);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lima_gagal_memblokir_pasangan_dan_ip() {
        let ip = "10.0.0.1";
        ok(ip, "admin");
        for _ in 0..MAX_FAILURES - 1 {
            fail(ip, "admin");
        }
        assert!(!check(ip, "admin"));
        fail(ip, "admin");
        assert!(check(ip, "admin"));
        assert!(!check(ip, "kasir"), "batas per-IP baru tercapai di 20");

        // Login sukses hanya mereset pasangan (IP, user), bukan kuota IP.
        ok(ip, "admin");
        assert!(!check(ip, "admin"), "pasangan yang sukses direset");

        for _ in 0..MAX_FAILURES_PER_IP {
            fail(ip, "lain");
        }
        assert!(check(ip, "kasir"), "IP diblokir setelah 20 kegagalan");
        ok(ip, "kasir");
        assert!(
            check(ip, "kasir"),
            "login sukses satu user tidak boleh mereset kuota IP"
        );
    }
}
