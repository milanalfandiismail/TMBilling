use super::apply::apply_dengan;
use super::*;
use std::os::windows::fs::OpenOptionsExt;

fn tmp(nama: &str) -> PathBuf {
    std::env::temp_dir().join(format!("tm_upd_{}_{}", std::process::id(), nama))
}

#[test]
fn swap_paths_menempatkan_berkas_di_folder_yang_sama() {
    let dir = std::path::Path::new("C:\\TMBILLING");
    let [exe, old, new, helper] = swap_paths(dir);
    assert_eq!(exe, dir.join("TMBilling.exe"));
    assert_eq!(old, dir.join("TMBilling.old.exe"));
    assert_eq!(new, dir.join("TMBilling.new.exe"));
    assert_eq!(helper, dir.join("TMBilling.update.exe"));
}

#[test]
fn apply_menimpa_exe_lama() {
    let new = tmp("baru.exe");
    let exe = tmp("lama.exe");
    std::fs::write(&new, b"baru").unwrap();
    std::fs::write(&exe, b"lama").unwrap();
    apply_dengan(&new, &exe, 3, 1).unwrap();
    assert_eq!(std::fs::read(&exe).unwrap(), b"baru");
    assert!(!new.exists());
    let _ = std::fs::remove_file(&exe);
}

#[test]
fn apply_menyerah_saat_tujuan_terkunci_dan_menyisakan_exe_lama() {
    let new = tmp("baru2.exe");
    let exe = tmp("lama2.exe");
    std::fs::write(&new, b"baru").unwrap();
    std::fs::write(&exe, b"lama").unwrap();
    // Tanpa FILE_SHARE_DELETE: meniru exe yang sedang berjalan.
    let kunci = std::fs::OpenOptions::new()
        .read(true)
        .share_mode(0x00000001)
        .open(&exe)
        .unwrap();
    assert!(apply_dengan(&new, &exe, 2, 1).is_err());
    drop(kunci);
    assert_eq!(std::fs::read(&exe).unwrap(), b"lama");
    let _ = std::fs::remove_file(&exe);
    let _ = std::fs::remove_file(&new);
}
