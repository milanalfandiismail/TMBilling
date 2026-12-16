use once_cell::sync::OnceCell;
use sha2::{Digest, Sha256};
use std::fs::File;
use std::fs::OpenOptions;
use std::io::Read;
use std::os::windows::fs::OpenOptionsExt;
use winreg::enums::*;
use winreg::RegKey;

// =========================================================================
// SECURITY LAYERS - FILE PROTECTION SYSTEM
// =========================================================================

// Global file lock handle (kept alive throughout program lifetime)
pub(super) static FILE_LOCK: OnceCell<File> = OnceCell::new();

/// Layer 1: Self-Verification - Check process name at startup
pub(super) fn verify_process_name(expected_name: &str) -> Result<(), String> {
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

/// Layer 3: File Lock - Prevent rename/delete while running
pub(super) fn lock_executable_file() -> Result<File, std::io::Error> {
    let exe_path = std::env::current_exe()?;

    // Open with exclusive access (no delete/rename allowed)
    OpenOptions::new()
        .read(true)
        .share_mode(0x00000001) // FILE_SHARE_READ only
        .open(&exe_path)
}

/// Layer 4: Registry Hash Verification - Detect file tampering
pub(super) fn verify_file_integrity() -> Result<(), String> {
    // Read expected hash from Registry (HKLM first, then HKCU)
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let hklm_key = hklm.open_subkey("Software\\TMBilling").ok();
    let hkcu_key = hkcu.open_subkey("Software\\TMBilling").ok();
    let expected_hash: String = match hklm_key {
        Some(k) => match k.get_value::<String, _>("Hash_MGCTM") {
            Ok(val) => val,
            Err(_) => hkcu_key
                .ok_or("Integrity hash not found in registry")?
                .get_value("Hash_MGCTM")
                .map_err(|_| "Integrity hash not found in registry")?,
        },
        None => hkcu_key
            .ok_or("Registry key not found")?
            .get_value("Hash_MGCTM")
            .map_err(|_| "Integrity hash not found in registry")?,
    };

    // Compute current file hash
    let exe_path = std::env::current_exe().map_err(|e| format!("Cannot get exe path: {}", e))?;

    let mut file =
        File::open(&exe_path).map_err(|e| format!("Cannot open exe for hashing: {}", e))?;

    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; 8192];

    loop {
        let n = file
            .read(&mut buffer)
            .map_err(|e| format!("Cannot read exe: {}", e))?;
        if n == 0 {
            break;
        }
        hasher.update(&buffer[..n]);
    }

    let current_hash = format!("{:X}", hasher.finalize());

    // Compare hashes (case-insensitive)
    if expected_hash.eq_ignore_ascii_case(&current_hash) {
        Ok(())
    } else {
        Err("File integrity check failed - executable may have been modified".to_string())
    }
}

fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    format!("{:x}", hasher.finalize())
}

pub(super) fn to_sha256_hash(val: &str) -> String {
    let val = val.trim();
    // Sudah berupa SHA256 hash (64 hex chars) — return as-is
    if val.len() == 64 && val.chars().all(|c| c.is_ascii_hexdigit()) {
        return val.to_lowercase();
    }
    // Plain text — hash langsung
    sha256_hex(val)
}
