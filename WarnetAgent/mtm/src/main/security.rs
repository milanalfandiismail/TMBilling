use std::path::PathBuf;

#[cfg(not(debug_assertions))]
use once_cell::sync::OnceCell;
#[cfg(not(debug_assertions))]
use sha2::{Digest, Sha256};
#[cfg(not(debug_assertions))]
use std::fs::File;
#[cfg(not(debug_assertions))]
use std::fs::OpenOptions;
#[cfg(not(debug_assertions))]
use std::os::windows::fs::OpenOptionsExt;
#[cfg(not(debug_assertions))]
use winreg::enums::*;
#[cfg(not(debug_assertions))]
use winreg::RegKey;

/// Layer 3: File Lock - Prevent rename/delete while running
#[cfg(not(debug_assertions))]
pub(super) fn lock_executable_file() -> Result<File, std::io::Error> {
    let exe_path = std::env::current_exe()?;
    OpenOptions::new()
        .read(true)
        .share_mode(0x00000001)
        .open(&exe_path)
}

#[cfg(not(debug_assertions))]
pub(super) static FILE_LOCK: OnceCell<File> = OnceCell::new();

pub(super) fn exe_dir() -> Option<PathBuf> {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
}

pub(super) fn locate_mgctm() -> (PathBuf, PathBuf) {
    let mut candidates = Vec::new();
    if let Some(d) = exe_dir() {
        candidates.push(d);
    }
    candidates.push(PathBuf::from(r"C:\TMBILLING"));
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        candidates.push(PathBuf::from(local).join("TMBilling"));
    }
    for dir in candidates {
        let exe = dir.join("MGCTM.exe");
        if exe.exists() {
            return (exe, dir);
        }
    }
    let dir = PathBuf::from(r"C:\TMBILLING");
    (dir.join("MGCTM.exe"), dir)
}

#[cfg(not(debug_assertions))]
pub(super) fn verify_file_integrity() -> Result<(), String> {
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let hklm_key = hklm.open_subkey("Software\\TMBilling").ok();
    let hkcu_key = hkcu.open_subkey("Software\\TMBilling").ok();
    let expected_hash: String = match hklm_key {
        Some(k) => match k.get_value::<String, _>("Hash_mtm") {
            Ok(val) => val,
            Err(_) => hkcu_key
                .ok_or("Integrity hash not found in registry")?
                .get_value("Hash_mtm")
                .map_err(|_| "Integrity hash not found in registry")?,
        },
        None => hkcu_key
            .ok_or("Registry key not found")?
            .get_value("Hash_mtm")
            .map_err(|_| "Integrity hash not found in registry")?,
    };
    let exe_path = std::env::current_exe().map_err(|e| format!("Cannot get exe path: {}", e))?;
    let mut file = std::fs::File::open(&exe_path)
        .map_err(|e| format!("Cannot open exe for hashing: {}", e))?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; 8192];
    loop {
        let n = std::io::Read::read(&mut file, &mut buffer)
            .map_err(|e| format!("Cannot read exe: {}", e))?;
        if n == 0 {
            break;
        }
        hasher.update(&buffer[..n]);
    }
    let current_hash = format!("{:X}", hasher.finalize());
    if expected_hash.eq_ignore_ascii_case(&current_hash) {
        Ok(())
    } else {
        Err("File integrity check failed - executable may have been modified".to_string())
    }
}
