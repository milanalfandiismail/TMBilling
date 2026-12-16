use std::path::Path;
use std::time::Duration;

use crate::platform::security;

use super::{catat, swap_paths};

/// Menukar exe setelah proses utama keluar. Dijalankan sebelum pemeriksaan keamanan di `main`
/// karena helper bukan bernama `TMBilling.exe`.
/// shortcut: kalau watchdog menghidupkan ulang exe sebelum swap, rename gagal terus dan
/// update batal; kasir cukup menekan Update Klien sekali lagi.
pub fn apply(new: &Path, exe: &Path) -> Result<(), String> {
    apply_dengan(new, exe, 120, 250)
}

/// Kembalikan `TMBilling.old.exe` ke `TMBilling.exe` beserta hash-nya jika binary baru bermasalah.
pub fn rollback_from_old(dir: &Path) -> Result<(), String> {
    let [exe, old, _, _] = swap_paths(dir);
    if !old.exists() {
        return Err("cadangan TMBilling.old.exe tidak ditemukan".into());
    }
    std::fs::copy(&old, &exe).map_err(|e| format!("rollback copy: {e}"))?;
    let h = security::hash_file(&exe)?;
    security::set_hashes(&h, Some(&h))?;
    catat("[update] rollback otomatis ke TMBilling.old.exe berhasil");
    Ok(())
}

// [Thread-Safety Note] apply_dengan berjalan di thread/proses worker terisolasi saat binary swap
pub(super) fn apply_dengan(
    new: &Path,
    exe: &Path,
    percobaan: u32,
    jeda_ms: u64,
) -> Result<(), String> {
    let mut terakhir = String::new();
    for _ in 0..percobaan {
        match std::fs::rename(new, exe) {
            Ok(()) => {
                let valid = std::fs::metadata(exe).map(|m| m.len() > 0).unwrap_or(false)
                    && security::hash_file(exe).is_ok();
                if !valid {
                    if let Some(dir) = exe.parent() {
                        let _ = rollback_from_old(dir);
                    }
                    return Err("exe hasil swap rusak, rollback dijalankan".into());
                }
                catat("[update] exe baru terpasang");
                return Ok(());
            }
            Err(e) => {
                // Exe lama masih termap beberapa milidetik setelah induk keluar.
                terakhir = e.to_string();
                std::thread::sleep(Duration::from_millis(jeda_ms));
            }
        }
    }
    // Swap batal: kembalikan hash ke isi exe yang benar-benar ada di disk.
    if let Ok(h) = security::hash_file(exe) {
        let _ = security::set_hashes(&h, Some(&h));
    }
    let _ = std::fs::remove_file(new);
    Err(format!("pasang exe: {terakhir}"))
}
