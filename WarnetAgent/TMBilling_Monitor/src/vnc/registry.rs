use super::super::*;
use super::debug::{log_debug, obfuscate_vnc_password};

pub(crate) fn write_vnc_password_to_registry(password: &str) -> Result<(), std::io::Error> {
    let encrypted = obfuscate_vnc_password(password);
    log_debug(&format!(
        "Menulis VNC Password ('{}') ke Registry (Bytes: {:02X?})",
        password, encrypted
    ));

    let targets = [
        (
            HKEY_CURRENT_USER,
            r"Software\TightVNC\Server",
            "HKCU\\Software\\TightVNC\\Server",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\TightVNC\Server",
            "HKLM\\Software\\TightVNC\\Server",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\WOW6432Node\TightVNC\Server",
            "HKLM\\Software\\WOW6432Node\\TightVNC\\Server",
        ),
        (
            HKEY_CURRENT_USER,
            r"Software\ORL\WinVNC3",
            "HKCU\\Software\\ORL\\WinVNC3",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\ORL\WinVNC3",
            "HKLM\\Software\\ORL\\WinVNC3",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\ORL\WinVNC3\Default",
            "HKLM\\Software\\ORL\\WinVNC3\\Default",
        ),
    ];

    for (hive, path, name) in &targets {
        let root = RegKey::predef(*hive);
        match root.create_subkey(path) {
            Ok(subkey) => {
                let reg_val = winreg::RegValue {
                    vtype: winreg::enums::REG_BINARY,
                    bytes: encrypted.clone(),
                };
                let _ = subkey.set_raw_value("Password", &reg_val);
                let _ = subkey.set_raw_value("ControlPassword", &reg_val);
                let _ = subkey.delete_value("PasswordViewOnly");
                let _ = subkey.set_value("UseVncAuthentication", &1u32);
                let _ = subkey.set_value("UseControlAuthentication", &0u32);
                let _ = subkey.set_value("RfbPort", &5900u32);
                let _ = subkey.set_value("AcceptRfbConnections", &1u32);
                let _ = subkey.set_value("AllowLoopback", &1u32);
                let _ = subkey.set_value("LoopbackOnly", &0u32);
                let _ = subkey.set_value("AlwaysShared", &1u32);
                let _ = subkey.set_value("NeverShared", &0u32);
                let _ = subkey.set_value("DisconnectAction", &0u32);
                let _ = subkey.set_value("AcceptHttpConnections", &0u32);
                log_debug(&format!(
                    "Sukses menulis konfigurasi VNC ke registry {}",
                    name
                ));
            }
            Err(e) => {
                log_debug(&format!("Lewati/gagal menulis registry {}: {:?}", name, e));
            }
        }
    }

    Ok(())
}

pub(crate) fn stop_tightvnc_portable() {
    log_debug("Menjalankan stop_tightvnc_portable...");

    // 1. Coba hentikan semua kemungkinan Windows Service VNC
    for svc in &["tvnserver", "winvnc", "uvnc_service", "vncserver"] {
        let _ = Command::new("net")
            .args(&["stop", svc])
            .creation_flags(0x08000000) // CREATE_NO_WINDOW
            .output();
    }

    // 2. Kill paksa semua sisa proses VNC
    for proc in &[
        "tvnserver.exe",
        "winvnc.exe",
        "vncserver.exe",
        "tvncontrol.exe",
    ] {
        let _ = Command::new("taskkill")
            .args(&["/F", "/IM", proc])
            .creation_flags(0x08000000) // CREATE_NO_WINDOW
            .output();
    }

    // 3. Bersihkan registry secara simetris di semua target
    let targets = [
        (
            HKEY_CURRENT_USER,
            r"Software\TightVNC\Server",
            "HKCU\\Software\\TightVNC\\Server",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\TightVNC\Server",
            "HKLM\\Software\\TightVNC\\Server",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\WOW6432Node\TightVNC\Server",
            "HKLM\\Software\\WOW6432Node\\TightVNC\\Server",
        ),
        (
            HKEY_CURRENT_USER,
            r"Software\ORL\WinVNC3",
            "HKCU\\Software\\ORL\\WinVNC3",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\ORL\WinVNC3",
            "HKLM\\Software\\ORL\\WinVNC3",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\ORL\WinVNC3\Default",
            "HKLM\\Software\\ORL\\WinVNC3\\Default",
        ),
    ];

    let values_to_delete = [
        "Password",
        "ControlPassword",
        "PasswordViewOnly",
        "UseVncAuthentication",
        "UseControlAuthentication",
        "RfbPort",
        "AcceptRfbConnections",
        "AllowLoopback",
        "LoopbackOnly",
        "AlwaysShared",
        "NeverShared",
        "DisconnectAction",
        "AcceptHttpConnections",
    ];

    for (hive, path, name) in &targets {
        let root = RegKey::predef(*hive);
        if let Ok(subkey) = root.open_subkey_with_flags(path, KEY_WRITE) {
            let mut deleted_count = 0;
            for val in &values_to_delete {
                if subkey.delete_value(val).is_ok() {
                    deleted_count += 1;
                }
            }
            log_debug(&format!(
                "Sukses membersihkan {} registry value dari {}",
                deleted_count, name
            ));
        } else {
            log_debug(&format!(
                "Registry path tidak ditemukan/tidak dapat dibuka untuk pembersihan: {}",
                name
            ));
        }
    }
}
