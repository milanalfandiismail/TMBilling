use std::os::windows::process::CommandExt;
use std::process::Command;
use std::ptr::null_mut;

use winapi::um::winuser::{MessageBoxW, MB_ICONINFORMATION, MB_OK};

use super::CREATE_NO_WINDOW;
use crate::util::to_wstring;

pub(super) fn finish_uninstall() {
    // 8. Tampilkan notifikasi sukses terlebih dahulu (blocking)
    unsafe {
        MessageBoxW(
            null_mut(),
            to_wstring(
                "Billing TMBilling telah berhasil di-uninstall secara permanen dari sistem!",
            )
            .as_ptr(),
            to_wstring("Sukses Uninstall").as_ptr(),
            MB_OK | MB_ICONINFORMATION,
        );
    }

    // Ubah Current Working Directory ke C:\ agar tidak ada handle folder C:\TMBILLING yang tertinggal
    let _ = std::env::set_current_dir(r"C:\");

    // 9. Self-Deletion & Deep Purge (via background detached PowerShell & CMD with PID exit wait)
    let my_pid = std::process::id();
    let exe_path = std::env::current_exe().unwrap_or_default();
    let exe_str = exe_path.to_string_lossy().to_string();
    let install_dir = exe_path
        .parent()
        .map(|p| p.to_string_lossy().into_owned())
        .unwrap_or_else(|| r"C:\TMBILLING".to_string());
    let install_dir_ps = install_dir.replace('\'', "''");

    let ps_script = format!(
        "$pidToWait = {pid};\
         try {{\
             $p = Get-Process -Id $pidToWait -ErrorAction SilentlyContinue;\
             if ($p) {{ $p.WaitForExit(15000); }}\
         }} catch {{}};\
         Start-Sleep -Seconds 2;\
         $targetExe = '{exe}';\
         $targetDir = '{install_dir_ps}';\
         $localDir = [System.IO.Path]::Combine($env:LOCALAPPDATA, 'TMBilling');\
         for ($i = 0; $i -lt 15; $i++) {{\
             if (Test-Path -LiteralPath $targetExe) {{\
                 Remove-Item -LiteralPath $targetExe -Force -ErrorAction SilentlyContinue;\
             }}\
             if (-not (Test-Path -LiteralPath $targetExe)) {{ break; }}\
             Start-Sleep -Milliseconds 500;\
         }};\
         for ($i = 0; $i -lt 15; $i++) {{\
             if (Test-Path -LiteralPath $targetDir) {{\
                 Remove-Item -LiteralPath $targetDir -Recurse -Force -ErrorAction SilentlyContinue;\
             }}\
             if (-not (Test-Path -LiteralPath $targetDir)) {{ break; }}\
             Start-Sleep -Milliseconds 500;\
         }};\
         if (Test-Path -LiteralPath $localDir) {{\
             Remove-Item -LiteralPath $localDir -Recurse -Force -ErrorAction SilentlyContinue;\
         }};\
         Stop-Service tvnserver -Force -ErrorAction SilentlyContinue;\
         sc.exe delete tvnserver 2>$null;",
        pid = my_pid,
        exe = exe_str.replace("'", "''")
    );

    let _ = Command::new("powershell")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            &ps_script,
        ])
        .current_dir(r"C:\")
        .creation_flags(CREATE_NO_WINDOW)
        .spawn();

    let localappdata_clean = if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        format!("& rmdir /s /q \"{}\\TMBilling\" >nul 2>&1 ", localappdata)
    } else {
        String::new()
    };

    let cmd_str = format!(
        "cd /d C:\\ & \
         ping 127.0.0.1 -n 4 >nul & \
         sc stop tvnserver >nul 2>&1 & sc delete tvnserver >nul 2>&1 & \
         reg delete \"HKLM\\Software\\TMBilling\" /f >nul 2>&1 & \
         reg delete \"HKCU\\Software\\TMBilling\" /f >nul 2>&1 & \
         reg delete \"HKCU\\Software\\TightVNC\" /f >nul 2>&1 & \
         reg delete \"HKLM\\Software\\TightVNC\" /f >nul 2>&1 & \
         reg delete \"HKCU\\Software\\ORL\" /f >nul 2>&1 & \
         reg delete \"HKLM\\Software\\ORL\" /f >nul 2>&1 & \
         reg delete \"HKLM\\SYSTEM\\CurrentControlSet\\Services\\tvnserver\" /f >nul 2>&1 & \
         attrib -r -s -h \"C:\\TMBILLING\\*.*\" /s /d >nul 2>&1 & \
         del /f /q /a \"{exe_str}\" >nul 2>&1 & \
         del /f /q /a \"C:\\TMBILLING\\TMBilling_Uninstaller.exe\" >nul 2>&1 & \
         del /f /q /a \"C:\\TMBILLING\\*.*\" >nul 2>&1 & \
         rmdir /s /q \"C:\\TMBILLING\\TightVNC\" >nul 2>&1 & \
         rmdir /s /q \"C:\\TMBILLING\" >nul 2>&1 \
         {localappdata_clean}& \
         ping 127.0.0.1 -n 2 >nul & \
         del /f /q /a \"{exe_str}\" >nul 2>&1 & \
         rmdir /s /q \"C:\\TMBILLING\" >nul 2>&1"
    );

    let _ = Command::new("cmd")
        .args(["/C", &cmd_str])
        .current_dir(r"C:\")
        .creation_flags(CREATE_NO_WINDOW)
        .spawn();

    std::process::exit(0);
}
