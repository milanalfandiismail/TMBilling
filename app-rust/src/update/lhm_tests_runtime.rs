use super::lhm;
use std::path::Path;
use std::time::{Duration, Instant};

#[test]
fn jalankan_exe_berhenti_dalam_batas_waktu() {
    let mulai = Instant::now();
    let sukses = lhm::jalankan_exe_berbatas(
        Path::new("cmd"),
        &["/C", "ping", "-n", "6", "127.0.0.1"],
        Duration::from_millis(150),
    );
    assert!(!sukses);
    assert!(mulai.elapsed() < Duration::from_secs(2));
}

#[test]
fn perintah_mulai_memakai_runas_dan_hidden() {
    let script = lhm::perintah_mulai(Path::new(r"C:\Program Files\TMBilling\TMLHMService.exe"));
    assert!(script.contains("-FilePath 'C:\\Program Files\\TMBilling\\TMLHMService.exe'"));
    assert!(script.contains("-Verb RunAs"));
    assert!(script.contains("-WindowStyle Hidden"));
    assert!(lhm::perintah_mulai(Path::new(r"C:\a'b\TMLHMService.exe")).contains("a''b"));
}

#[test]
fn installer_menunggu_driver_berhenti_sebelum_lanjut() {
    let isi = std::fs::read_to_string(
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../installer/TMBilling-Server.iss"),
    )
    .unwrap();
    assert!(isi.contains("procedure HentikanLhmDanDriver;"));
    assert!(isi.matches("  HentikanLhmDanDriver;").count() >= 2);
    assert!(isi.contains("Sleep(500)"));
}
