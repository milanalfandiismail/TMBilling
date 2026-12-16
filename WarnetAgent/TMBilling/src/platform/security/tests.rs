use super::hashes_match;

#[test]
fn identical_hash_is_accepted() {
    assert!(hashes_match("A1B2C3", "A1B2C3"));
}

#[test]
fn hash_comparison_ignores_case() {
    assert!(hashes_match("A1B2C3", "a1b2c3"));
}

#[test]
fn different_hash_is_rejected() {
    assert!(!hashes_match("A1B2C3", "A1B2C4"));
}

#[test]
fn hash_bytes_stabil_dan_huruf_besar() {
    let h = super::hash_bytes(b"abc");
    assert_eq!(
        h,
        "BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD"
    );
    assert_eq!(h.len(), 64);
}

#[test]
fn hash_file_sama_dengan_hash_bytes() {
    let path = std::env::temp_dir().join(format!(
        "tm_hash_{}_{}.bin",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    std::fs::write(&path, b"isi-paket").unwrap();
    let dari_file = super::hash_file(&path).unwrap();
    std::fs::remove_file(&path).ok();
    assert_eq!(dari_file, super::hash_bytes(b"isi-paket"));
}

#[test]
fn berkas_terkunci_tetap_bisa_di_rename() {
    let dir = std::env::temp_dir();
    let asal = dir.join(format!("tm_lock_{}.bin", std::process::id()));
    let tujuan = dir.join(format!("tm_lock_{}.old.bin", std::process::id()));
    std::fs::write(&asal, b"x").unwrap();
    let kunci = super::lock_file(&asal).unwrap();
    std::fs::rename(&asal, &tujuan).expect("rename harus boleh saat terkunci");
    drop(kunci);
    std::fs::remove_file(&tujuan).ok();
}

#[test]
fn hash_lama_diterima_saat_swap_belum_selesai() {
    assert!(super::hash_diterima("H1", Some("H2"), Some("H1")));
    assert!(super::hash_diterima("H2", Some("H2"), Some("H1")));
    assert!(!super::hash_diterima("H3", Some("H2"), Some("H1")));
    assert!(!super::hash_diterima("H1", Some("H2"), None));
}

#[test]
fn rename_menimpa_exe_terkunci_tanpa_celah() {
    let dir = std::env::temp_dir();
    let exe = dir.join(format!("tm_swap_{}.bin", std::process::id()));
    let baru = dir.join(format!("tm_swap_{}.new.bin", std::process::id()));
    std::fs::write(&exe, b"lama").unwrap();
    let kunci = super::lock_file(&exe).unwrap();
    std::fs::write(&baru, b"baru").unwrap();
    std::fs::rename(&baru, &exe).expect("rename harus menimpa exe yang terkunci");
    drop(kunci);
    assert_eq!(std::fs::read(&exe).unwrap(), b"baru");
    std::fs::remove_file(&exe).ok();
}
