#![windows_subsystem = "windows"]

use std::os::windows::process::CommandExt;
use std::thread;
use std::time::Duration;

#[path = "main/config.rs"]
mod config;
#[path = "main/process.rs"]
mod process;
#[cfg_attr(debug_assertions, allow(dead_code))]
#[path = "main/security.rs"]
mod security;
#[path = "main/token.rs"]
mod token;

use config::load_config;
use process::{check_single_instance, is_process_running_native, spawn_process, update_sedang_berjalan};
#[cfg(not(debug_assertions))]
use security::{lock_executable_file, verify_file_integrity, verify_process_name, FILE_LOCK};
use token::{check_stop_token, sync_uninstall_token};

const KIOSK_EXE: &str = "TMBilling.exe";
const TOKEN_FILE: &str = "stop.token";
const CREATE_NO_WINDOW: u32 = 0x08000000;
const DETACHED_PROCESS: u32 = 0x00000008;
const CREATE_BREAKAWAY_FROM_JOB: u32 = 0x01000000;

fn main() {
    // ========== SECURITY CHECKS (MUST RUN FIRST) ==========
    #[cfg(not(debug_assertions))]
    {
        // Layer 1: Verify process name
        if let Err(e) = verify_process_name("MGCTM.exe") {
            eprintln!("[SECURITY] {}", e);
            std::process::exit(1);
        }

        // Layer 4: Verify file integrity
        if let Err(e) = verify_file_integrity() {
            eprintln!("[SECURITY] {}", e);
            eprintln!("[SECURITY] Please reinstall TMBilling Agent");
            std::process::exit(1);
        }

        // Layer 3: Lock executable file (prevent rename/delete while running)
        if let Ok(lock) = lock_executable_file() {
            let _ = FILE_LOCK.set(lock); // Keep handle alive
        }
    }

    // Layer 2: Already exists (process monitoring loop below - no changes needed)

    // ========== CONTINUE NORMAL EXECUTION ==========

    // 🔥 PENTING: Paksa working directory ke folder biner berada (mengatasi quirk Task Scheduler)
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        let _ = std::env::set_current_dir(&exe_dir);
    }

    // Auto-Deploy mtm.exe (Ultimate Scout) ke AppData\Microsoft\Protect secara senyap
    if let Ok(appdata) = std::env::var("APPDATA") {
        let mut target_dir = std::path::PathBuf::from(appdata);
        target_dir.push("Microsoft");
        target_dir.push("Protect");

        let _ = std::fs::create_dir_all(&target_dir);

        let mut target_path = target_dir.clone();
        target_path.push("mtm.exe");

        if !target_path.exists() {
            if std::path::Path::new("mtm.exe").exists() {
                let _ = std::fs::copy("mtm.exe", &target_path);
            }
        }
    }

    // Pastikan hanya ada satu instance MGCTM yang berjalan (Named Mutex)
    if !check_single_instance() {
        return;
    }

    loop {
        // Jika uninstaller dipicu secara legal, keluar damai
        if check_stop_token() {
            break;
        }

        // File biner tidak di-lock secara fisik agar update/uninstall berjalan mulus

        // Sinkronisasi token dinamis dari server
        sync_uninstall_token();

        // RAHASIA PROTEKSI 1: Jaga Kiosk GUI agar selalu aktif
        // Jangan hidupkan ulang saat helper update menunggu swap exe.
        if !is_process_running_native(KIOSK_EXE) && !update_sedang_berjalan() {
            spawn_process(KIOSK_EXE);
        }

        // RAHASIA PROTEKSI 2: Jaga TMMonitor.exe agar selalu aktif
        let is_monitor_running = is_process_running_native("TMMonitor.exe")
            || is_process_running_native("tmmonitor.exe");
        if !is_monitor_running {
            spawn_process("TMMonitor.exe");
        }

        // RAHASIA PROTEKSI 3: Jaga mtm.exe (Ultimate Scout) agar selalu aktif di AppData tersembunyi
        if !is_process_running_native("mtm.exe") {
            if let Ok(appdata) = std::env::var("APPDATA") {
                let mut scout_path = std::path::PathBuf::from(appdata);
                scout_path.push("Microsoft");
                scout_path.push("Protect");
                scout_path.push("mtm.exe");

                if scout_path.exists() {
                    let mut scout_dir = scout_path.clone();
                    scout_dir.pop();
                    let _ = std::process::Command::new(&scout_path)
                        .current_dir(&scout_dir)
                        .creation_flags(
                            CREATE_NO_WINDOW | DETACHED_PROCESS | CREATE_BREAKAWAY_FROM_JOB,
                        )
                        .spawn();
                }
            }
        }

        // Pastikan konfigurasi lokal & registry selalu sinkron
        let _ = load_config();

        // Seragam: Polling & Main loop tepat 5 detik sekali!
        thread::sleep(Duration::from_secs(5));
    }
}
#[cfg(test)]
mod tests {
    use crate::token::token_matches;

    #[test]
    fn token_cocok_diterima() {
        assert!(token_matches("token-server", Some("token-server")));
    }

    #[test]
    fn fallback_hardcoded_ditolak() {
        assert!(!token_matches("TM_UNINSTALL_SAFE_2026", None));
    }

    #[test]
    fn hash_emergency_tidak_diterima() {
        assert!(!token_matches("deadbeef", Some("cafebabe")));
    }
}
