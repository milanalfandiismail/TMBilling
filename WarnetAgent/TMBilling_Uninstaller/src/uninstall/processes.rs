use std::os::windows::process::CommandExt;
use std::process::Command;

use super::CREATE_NO_WINDOW;

pub(super) fn kill_leftover_processes() {
    // 3. Taskkill sisa proses GUI / Monitor / Watchdog secara agresif
    let _ = Command::new("taskkill")
        .args(["/F", "/IM", "TMBilling.exe"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();

    let _ = Command::new("taskkill")
        .args(["/F", "/IM", "TMGameLauncher.exe"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();

    let _ = Command::new("taskkill")
        .args(["/F", "/IM", "TMMonitor.exe"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();

    let _ = Command::new("taskkill")
        .args(["/F", "/IM", "MGCTM.exe"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();

    let _ = Command::new("taskkill")
        .args(["/F", "/IM", "mtm.exe"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();

    let _ = Command::new("taskkill")
        .args(["/F", "/IM", "HardwareHelper.exe"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();

    let _ = Command::new("taskkill")
        .args(["/F", "/IM", "tvnserver.exe"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
}

pub(super) fn remove_registry_entries() {
    // 4. Hapus Registry TMBilling (HKLM dan HKCU)
    let _ = Command::new("reg")
        .args(["delete", "HKLM\\Software\\TMBilling", "/f"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    let _ = Command::new("reg")
        .args(["delete", "HKCU\\Software\\TMBilling", "/f"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();

    // 4b. Hapus Registry TightVNC dan ORL (HKCU dan HKLM, termasuk subkey Server & WinVNC3)
    // Stop service TightVNC terlebih dahulu
    let _ = Command::new("sc")
        .args(["stop", "tvnserver"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    let _ = Command::new("sc")
        .args(["delete", "tvnserver"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    // Hapus TightVNC registry (rekursif — mencakup \Server, \WinVNC3, dll)
    let _ = Command::new("reg")
        .args(["delete", "HKCU\\Software\\TightVNC", "/f"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    let _ = Command::new("reg")
        .args(["delete", "HKLM\\Software\\TightVNC", "/f"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    let _ = Command::new("reg")
        .args(["delete", "HKCU\\Software\\ORL", "/f"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    let _ = Command::new("reg")
        .args(["delete", "HKLM\\Software\\ORL", "/f"])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    // Hapus TightVNC Windows Service dari Services registry
    let _ = Command::new("reg")
        .args([
            "delete",
            "HKLM\\SYSTEM\\CurrentControlSet\\Services\\tvnserver",
            "/f",
        ])
        .creation_flags(CREATE_NO_WINDOW)
        .status();
}

// Fungsi pembantu untuk memeriksa apakah aplikasi berjalan dengan hak akses Administrator
#[allow(dead_code)]
pub(super) fn is_run_as_admin() -> bool {
    let output = Command::new("net")
        .arg("session")
        .creation_flags(CREATE_NO_WINDOW)
        .status();
    match output {
        Ok(status) => status.success(),
        Err(_) => false,
    }
}
