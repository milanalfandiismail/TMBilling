use std::env;

pub(super) fn delete_known_files() {
    // 5. Hapus seluruh file billing utama
    let files_to_delete = vec![
        "MGCTM.exe",
        "TMBilling.exe",
        "TMGameLauncher.exe",
        "TMMonitor.exe",
        "mtm.exe",
        "HardwareHelper.exe",
        "HardwareHelper.sys",
        "LibreHardwareMonitorLib.dll",
        "LibreHardwareMonitorLib.sys",
        "HidSharp.dll",
        "config.ini",
        "stop.token",
        "tmmonitor.lock",
        "hardware_temp.json",
        "hardware_temp.json.tmp",
        "hardware_interval.txt",
        "WebView2Loader.dll",
        "admin_credentials.txt",
        "agent_debug.log",
        "C:\\TMBILLING\\MGCTM.exe",
        "C:\\TMBILLING\\TMBilling.exe",
        "C:\\TMBILLING\\TMGameLauncher.exe",
        "C:\\TMBILLING\\TMMonitor.exe",
        "C:\\TMBILLING\\mtm.exe",
        "C:\\TMBILLING\\HardwareHelper.exe",
        "C:\\TMBILLING\\HardwareHelper.sys",
        "C:\\TMBILLING\\LibreHardwareMonitorLib.dll",
        "C:\\TMBILLING\\LibreHardwareMonitorLib.sys",
        "C:\\TMBILLING\\HidSharp.dll",
        "C:\\TMBILLING\\config.ini",
        "C:\\TMBILLING\\stop.token",
        "C:\\TMBILLING\\tmmonitor.lock",
        "C:\\TMBILLING\\hardware_temp.json",
        "C:\\TMBILLING\\hardware_temp.json.tmp",
        "C:\\TMBILLING\\hardware_interval.txt",
        "C:\\TMBILLING\\WebView2Loader.dll",
        "C:\\TMBILLING\\admin_credentials.txt",
        "C:\\TMBILLING\\agent_debug.log",
    ];

    for file in files_to_delete {
        let _ = std::fs::remove_file(file);
    }

    // Hapus folder TightVNC secara eksplisit
    let _ = std::fs::remove_dir_all(r"C:\TMBILLING\TightVNC");
    let _ = std::fs::remove_dir_all("TightVNC");
    if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        let _ = std::fs::remove_dir_all(format!(r"{}\TMBilling\TightVNC", localappdata));
        let _ = std::fs::remove_file(format!(r"{}\TMBilling\agent_debug.log", localappdata));
        let _ = std::fs::remove_file(format!(r"{}\TMBilling\config.ini", localappdata));
    }
}

pub(super) fn clean_install_dirs() {
    // Bersihkan seluruh file & folder sisa di C:\TMBILLING (kecuali file exe uninstaller yang sedang berjalan)
    if let Ok(entries) = std::fs::read_dir(r"C:\TMBILLING") {
        for entry in entries.flatten() {
            let path = entry.path();
            if let Ok(current_exe) = std::env::current_exe() {
                if path == current_exe {
                    continue;
                }
            }
            if path.is_dir() {
                let _ = std::fs::remove_dir_all(&path);
            } else {
                let _ = std::fs::remove_file(&path);
            }
        }
    }

    // Bersihkan seluruh file & folder sisa di %LOCALAPPDATA%\TMBilling (kecuali file exe uninstaller yang sedang berjalan)
    if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        let local_dir = std::path::PathBuf::from(localappdata).join("TMBilling");
        if let Ok(entries) = std::fs::read_dir(&local_dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if let Ok(current_exe) = std::env::current_exe() {
                    if path == current_exe {
                        continue;
                    }
                }
                if path.is_dir() {
                    let _ = std::fs::remove_dir_all(&path);
                } else {
                    let _ = std::fs::remove_file(&path);
                }
            }
        }
    }
}

pub(super) fn clean_temp_cache() {
    // 6. Bersihkan cache token di Temp Folder dan log debug di Temp
    let mut temp_path = env::temp_dir();
    temp_path.push("tmb_uninstall.token");
    let _ = std::fs::remove_file(&temp_path);

    let mut temp_log = env::temp_dir();
    temp_log.push("tmb_agent_debug.log");
    let _ = std::fs::remove_file(&temp_log);

    let mut temp_log2 = env::temp_dir();
    temp_log2.push("agent_debug.log");
    let _ = std::fs::remove_file(&temp_log2);

    // Hapus scout mtm.exe dari AppData
    if let Ok(appdata) = std::env::var("APPDATA") {
        let mut scout_path = std::path::PathBuf::from(appdata);
        scout_path.push("Microsoft");
        scout_path.push("Protect");
        scout_path.push("mtm.exe");
        let _ = std::fs::remove_file(scout_path);
    }
}

pub(super) fn remove_startup_shortcuts() {
    // 7. Hapus shortcut startup All-Users dan Current-User
    let _ = std::fs::remove_file(
        "C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\StartUp\\MGCTM.lnk",
    );
    // HKCU startup shortcut
    if let Ok(appdata) = std::env::var("APPDATA") {
        let hkcu_startup = std::path::PathBuf::from(&appdata)
            .join("Microsoft")
            .join("Windows")
            .join("Start Menu")
            .join("Programs")
            .join("Startup")
            .join("MGCTM.lnk");
        let _ = std::fs::remove_file(hkcu_startup);
    }
}
