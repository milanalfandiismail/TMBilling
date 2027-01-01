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

#[test]
fn kegagalan_bersamaan_tidak_kehilangan_entri_persistensi() {
    let dir = std::env::temp_dir().join(format!("tmb_throttle_{}", std::process::id()));
    let _ = std::fs::create_dir_all(&dir);
    init_persistence(&dir);
    let handles: Vec<_> = (0..8)
        .map(|i| std::thread::spawn(move || fail("10.8.8.8", &format!("t{i}"))))
        .collect();
    for h in handles {
        h.join().unwrap();
    }
    let saved = load_persisted();
    for i in 0..8 {
        assert!(saved.contains_key(&pair_key("10.8.8.8", &format!("t{i}"))));
    }
    assert!(saved.contains_key(&ip_key("10.8.8.8")));
}
