use std::sync::Mutex;
use tmbilling_server::utils::constants::IDEMPOTENCY_MAX_KEYS;
use tmbilling_server::utils::idempotency;

// Store bersifat proses-global: test di file ini diserialkan lewat mutex.
static SERIAL: Mutex<()> = Mutex::new(());

#[test]
fn klaim_tunggal_release_dan_kunci_kosong() {
    let _guard = SERIAL.lock().unwrap_or_else(|e| e.into_inner());
    idempotency::reset();
    assert!(idempotency::claim("req-1"), "klaim pertama harus lolos");
    assert!(!idempotency::claim("req-1"), "klaim kedua harus ditolak");
    idempotency::release("req-1");
    assert!(idempotency::claim("req-1"), "setelah release boleh lagi");
    assert!(idempotency::claim(""));
    assert!(idempotency::claim(""));
}

#[test]
fn eviksi_hanya_membuang_kunci_tertua() {
    let _guard = SERIAL.lock().unwrap_or_else(|e| e.into_inner());
    idempotency::reset();
    for i in 0..IDEMPOTENCY_MAX_KEYS {
        assert!(idempotency::claim(&format!("lama-{i}")));
    }
    assert!(
        idempotency::claim("baru"),
        "kunci baru tetap diterima saat peta penuh"
    );
    assert!(
        idempotency::claim("lama-0"),
        "kunci tertua dibuang, bukan seluruh peta"
    );
    assert!(
        !idempotency::claim("baru"),
        "kunci baru tidak ikut terbuang oleh eviksi"
    );
    idempotency::reset();
}

#[test]
fn klaim_duplikat_saat_penuh_tidak_evict_kunci() {
    let _guard = SERIAL.lock().unwrap_or_else(|e| e.into_inner());
    idempotency::reset();
    for i in 0..IDEMPOTENCY_MAX_KEYS {
        assert!(idempotency::claim(&format!("lama-{i}")));
    }
    assert!(
        !idempotency::claim("lama-0"),
        "duplikat saat penuh harus ditolak tanpa evict"
    );
    idempotency::reset();
}

#[test]
fn guard_melepas_kunci_saat_drop() {
    let _guard = SERIAL.lock().unwrap_or_else(|e| e.into_inner());
    idempotency::reset();
    {
        let _g = idempotency::IdempotencyGuard::acquire(Some("guard-1")).unwrap();
        assert!(!idempotency::claim("guard-1"), "kunci masih ditahan guard");
    }
    assert!(idempotency::claim("guard-1"), "drop harus melepas kunci");
    idempotency::reset();
}
