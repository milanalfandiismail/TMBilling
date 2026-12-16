use std::fs;

use super::config::{fetch_uninstall_token_from_api, load_config};
use super::crypto::sha256_hex;
use super::security::exe_dir;

// Cek apakah ada file token shutdown yang valid ditulis oleh uninstaller
pub(super) fn check_legal_shutdown() -> bool {
    let mut possible_paths = Vec::new();
    if let Some(d) = exe_dir() {
        possible_paths.push(d.join("stop.token"));
    }
    possible_paths.extend([
        std::path::PathBuf::from("C:\\TMBILLING\\stop.token"),
        std::path::PathBuf::from("stop.token"),
    ]);
    if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        possible_paths.push(
            std::path::PathBuf::from(localappdata)
                .join("TMBilling")
                .join("stop.token"),
        );
    }

    for token_path in possible_paths {
        if fs::metadata(&token_path).is_ok() {
            if let Ok(token_content) = fs::read_to_string(&token_path) {
                let clean_token = token_content.trim();
                if !clean_token.is_empty() {
                    // 1. Cek token uninstall aktif lewat API jika online
                    if let Ok(api_token) = fetch_uninstall_token_from_api() {
                        if clean_token == api_token {
                            return true;
                        }
                    }

                    // 2. Cek token darurat (Emergency Token) offline/online via SHA-256 hash atau direct match
                    let (_, _, _, em_token) = load_config();
                    let clean_hash = sha256_hex(clean_token);
                    if clean_hash.eq_ignore_ascii_case(&em_token.trim())
                        || clean_token == em_token.trim()
                    {
                        return true;
                    }
                }
            }
        }
    }
    false
}

// Cek keaktifan proses secara senyap via WinAPI (tanpa flicker/cmd.exe!)
pub(super) fn is_process_running_native(name: &str) -> bool {
    use std::ptr::null_mut;
    use winapi::um::handleapi::CloseHandle;
    use winapi::um::tlhelp32::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };

    let mut running = false;
    let name_lower = name.to_lowercase();
    unsafe {
        let snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot != null_mut() {
            let mut entry: PROCESSENTRY32W = std::mem::zeroed();
            entry.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;

            if Process32FirstW(snapshot, &mut entry) != 0 {
                loop {
                    let len = entry
                        .szExeFile
                        .iter()
                        .position(|&c| c == 0)
                        .unwrap_or(entry.szExeFile.len());
                    let exe_name = String::from_utf16_lossy(&entry.szExeFile[..len]);
                    let clean_name = exe_name.trim().to_lowercase();
                    if clean_name == name_lower {
                        running = true;
                        break;
                    }
                    if Process32NextW(snapshot, &mut entry) == 0 {
                        break;
                    }
                }
            }
            CloseHandle(snapshot);
        }
    }
    running
}
