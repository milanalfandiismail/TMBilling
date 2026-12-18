#![windows_subsystem = "windows"]

#[path = "main/config.rs"]
mod config;
#[path = "main/crypto.rs"]
mod crypto;
#[path = "main/process.rs"]
mod process;
#[path = "main/security.rs"]
mod security;

use std::fs;
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::thread;
use std::time::Duration;

use process::{check_legal_shutdown, is_process_running_native};
use security::locate_mgctm;
#[cfg(not(debug_assertions))]
use security::{lock_executable_file, verify_file_integrity, FILE_LOCK};

const CREATE_NO_WINDOW: u32 = 0x08000000;
const DETACHED_PROCESS: u32 = 0x00000008;
const CREATE_BREAKAWAY_FROM_JOB: u32 = 0x01000000;

fn main() {
    #[cfg(not(debug_assertions))]
    if verify_file_integrity().is_err() {
        std::process::exit(1);
    }
    // ========== FILE LOCK ==========
    #[cfg(not(debug_assertions))]
    {
        if let Ok(lock) = lock_executable_file() {
            let _ = FILE_LOCK.set(lock);
        }
    }

    // Admin install memakai C:\TMBILLING, non-admin memakai %LOCALAPPDATA%\TMBilling.
    let (target_app_path, target_app_dir) = locate_mgctm();

    loop {
        // 1. Cek apakah uninstaller sedang meminta shutdown legal secara aman
        if check_legal_shutdown() {
            break; // Keluar dari loop pemantauan dengan damai
        }

        // 2. Pastikan file MGCTM.exe ada di folder target
        if fs::metadata(&target_app_path).is_ok() {
            // Cek apakah MGCTM.exe sedang menyala
            if !is_process_running_native("MGCTM.exe") {
                // Spawn kembali MGCTM.exe dengan tenang tanpa memicu command prompt flashing
                let _ = Command::new(&target_app_path)
                    .current_dir(&target_app_dir)
                    .creation_flags(CREATE_NO_WINDOW | DETACHED_PROCESS | CREATE_BREAKAWAY_FROM_JOB)
                    .spawn();
            }
        }

        // Seragam: Cek setiap 5 detik sekali!
        thread::sleep(Duration::from_secs(5));
    }
}
