#[cfg(not(debug_assertions))]
use once_cell::sync::OnceCell;
use sha2::{Digest, Sha256};
use std::fs::File;
use std::fs::OpenOptions;
use std::io::Read;
use std::os::windows::fs::OpenOptionsExt;
use winreg::enums::*;
use winreg::RegKey;

/// Handle kept alive for the whole process so the exe cannot be renamed or deleted.
#[cfg(not(debug_assertions))]
pub static FILE_LOCK: OnceCell<File> = OnceCell::new();

#[cfg_attr(debug_assertions, allow(dead_code))]
pub fn verify_process_name(expected_name: &str) -> Result<(), String> {
    let exe_path = std::env::current_exe().map_err(|e| format!("Cannot get exe path: {}", e))?;
    let exe_name = exe_path
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or("Invalid executable name")?;
    if exe_name.eq_ignore_ascii_case(expected_name) {
        Ok(())
    } else {
        Err(format!(
            "Security: Invalid executable name. Expected '{}', got '{}'",
            expected_name, exe_name
        ))
    }
}

#[cfg(not(debug_assertions))]
pub fn lock_executable_file() -> Result<File, std::io::Error> {
    let exe_path = std::env::current_exe()?;
    lock_file(&exe_path)
}

/// Tulis ditolak, tapi `FILE_SHARE_DELETE` diizinkan supaya update bisa me-rename exe yang
/// sedang berjalan. Tanpa bit itu `rename` gagal dengan sharing violation dan update mati diam.
#[cfg_attr(debug_assertions, allow(dead_code))]
pub fn lock_file(path: &std::path::Path) -> Result<File, std::io::Error> {
    OpenOptions::new()
        .read(true)
        .share_mode(0x00000001 | 0x00000004) // FILE_SHARE_READ | FILE_SHARE_DELETE
        .open(path)
}

/// SHA-256 isi berkas; format sama dengan pembanding `verify_file_integrity`.
#[cfg_attr(debug_assertions, allow(dead_code))]
pub fn hash_file(path: &std::path::Path) -> Result<String, String> {
    let mut file = File::open(path).map_err(|e| format!("Cannot open file for hashing: {}", e))?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; 8192];
    loop {
        let n = file
            .read(&mut buffer)
            .map_err(|e| format!("Cannot read file: {}", e))?;
        if n == 0 {
            break;
        }
        hasher.update(&buffer[..n]);
    }
    Ok(format!("{:X}", hasher.finalize()))
}

/// SHA-256 byte di memori, dipakai untuk membandingkan paket sebelum ditulis.
#[cfg_attr(debug_assertions, allow(dead_code))]
pub fn hash_bytes(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    format!("{:X}", hasher.finalize())
}

/// Menulis `Hash_TMBilling` (+ opsional `Hash_TMBilling_prev`) ke hive yang lebih dulu dibaca
/// `verify_file_integrity`. Tidak boleh menurun ke HKCU saat HKLM sudah ada tapi tidak bisa
/// ditulis: boot akan membaca hash lama dan klien keluar sendiri. Lebih baik update gagal.
///
/// `prev` ditulis lebih dulu supaya mati listrik di antara dua penulisan tetap menyisakan
/// satu hash yang cocok dengan exe di disk.
#[cfg_attr(debug_assertions, allow(dead_code))]
pub fn set_hashes(current: &str, prev: Option<&str>) -> Result<(), String> {
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let kunci = if hklm.open_subkey("Software\\TMBilling").is_ok() {
        hklm.open_subkey_with_flags("Software\\TMBilling", KEY_SET_VALUE)
            .map_err(|e| format!("Cannot open HKLM registry for writing: {}", e))?
    } else if hkcu.open_subkey("Software\\TMBilling").is_ok() {
        hkcu.open_subkey_with_flags("Software\\TMBilling", KEY_SET_VALUE)
            .map_err(|e| format!("Cannot open HKCU registry for writing: {}", e))?
    } else {
        match hklm.create_subkey("Software\\TMBilling") {
            Ok((key, _)) => key,
            Err(_) => {
                let (key, _) = hkcu
                    .create_subkey("Software\\TMBilling")
                    .map_err(|e| format!("Cannot create registry key: {}", e))?;
                key
            }
        }
    };
    match prev {
        Some(h) => kunci
            .set_value("Hash_TMBilling_prev", &h.to_string())
            .map_err(|e| format!("Cannot write registry: {}", e))?,
        None => {
            let _ = kunci.delete_value("Hash_TMBilling_prev");
        }
    }
    kunci
        .set_value("Hash_TMBilling", &current.to_string())
        .map_err(|e| format!("Cannot write registry: {}", e))
}

/// Compares the registry hash with the exe hash; skipped in debug builds.
#[cfg(not(debug_assertions))]
pub fn verify_file_integrity() -> Result<(), String> {
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let hklm_key = hklm.open_subkey("Software\\TMBilling").ok();
    let hkcu_key = hkcu.open_subkey("Software\\TMBilling").ok();
    let (subkey, current): (RegKey, String) = match hklm_key {
        Some(k) => match k.get_value::<String, _>("Hash_TMBilling") {
            Ok(val) => (k, val),
            Err(_) => {
                let k2 = hkcu_key.ok_or("Integrity hash not found in registry")?;
                let val = k2
                    .get_value("Hash_TMBilling")
                    .map_err(|_| "Integrity hash not found in registry")?;
                (k2, val)
            }
        },
        None => {
            let k2 = hkcu_key.ok_or("Registry key not found")?;
            let val = k2
                .get_value("Hash_TMBilling")
                .map_err(|_| "Integrity hash not found in registry")?;
            (k2, val)
        }
    };
    let prev: Option<String> = subkey.get_value("Hash_TMBilling_prev").ok();

    let exe_path = std::env::current_exe().map_err(|e| format!("Cannot get exe path: {}", e))?;
    let current_hash = hash_file(&exe_path)?;
    if hash_diterima(&current_hash, Some(&current), prev.as_deref()) {
        // Exe sudah versi final: hash lama tidak diperlukan lagi (dan tidak boleh terus
        // diterima, supaya update yang gagal tidak jadi celah downgrade permanen).
        if hashes_match(&current, &current_hash) {
            let _ = subkey.delete_value("Hash_TMBilling_prev");
        }
        Ok(())
    } else {
        Err("File integrity check failed - executable may have been modified".to_string())
    }
}

/// Dua hash diterima: `Hash_TMBilling` ditulis sebelum exe diganti, jadi bila proses mati
/// sebelum rename, exe lama hanya cocok dengan `Hash_TMBilling_prev`.
#[cfg_attr(debug_assertions, allow(dead_code))]
pub fn hash_diterima(exe: &str, current: Option<&str>, prev: Option<&str>) -> bool {
    current.is_some_and(|h| hashes_match(h, exe)) || prev.is_some_and(|h| hashes_match(h, exe))
}

/// Kept outside the cfg gate so it stays tested in debug builds.
#[cfg_attr(debug_assertions, allow(dead_code))]
pub fn hashes_match(expected: &str, actual: &str) -> bool {
    expected.eq_ignore_ascii_case(actual)
}

#[cfg(test)]
#[path = "security/tests.rs"]
mod tests;
