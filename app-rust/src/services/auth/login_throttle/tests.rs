use super::*;
use std::collections::HashMap;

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

#[test]
fn map_lokal_dibatasi_max_tracked_keys() {
    let mut map = HashMap::new();
    let now = Instant::now();
    for i in 0..(MAX_TRACKED_KEYS + 4) {
        let ip = format!("10.{}.{}.{}", i / 65536, (i / 256) % 256, i % 256);
        record_failure(&mut map, &ip, "user", now);
    }
    assert!(map.len() <= MAX_TRACKED_KEYS);
}
