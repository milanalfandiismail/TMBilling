use super::security::to_sha256_hash;
use std::fs;
use winreg::enums::*;
use winreg::RegKey;

// Memuat konfigurasi hibrida (Registry -> config.ini -> default)
// Jika terdeteksi plain text, langsung dikonversi menjadi hash SHA-256 dan disimpan kembali!
pub(super) fn load_config() -> (String, String, String, String) {
    let mut reg_url = None;
    let mut reg_api_key = None;
    let mut reg_em_user = None;
    let mut reg_em_token = None;

    // 1. Coba baca dari Registry
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);

    // Url & ApiKey: HKLM dulu (machine-wide setting)
    let machine_reg = hklm
        .open_subkey("Software\\TMBilling")
        .or_else(|_| hkcu.open_subkey("Software\\TMBilling"));
    if let Ok(subkey) = machine_reg {
        if let Ok(u) = subkey.get_value::<String, _>("Url") {
            if !u.trim().is_empty() {
                reg_url = Some(u);
            }
        }
        if let Ok(k) = subkey.get_value::<String, _>("ApiKey") {
            let k_trimmed = k.trim().to_string();
            if !k_trimmed.is_empty() {
                reg_api_key = Some(k_trimmed);
            }
        }
    }

    // EmergencyUser & EmergencyToken: HKCU dulu (write_config.ps1 selalu tulis HKCU dengan SHA256 terbaru)
    // HKLM bisa berisi XOR-format lama yang sudah tidak valid
    let user_reg = hkcu
        .open_subkey("Software\\TMBilling")
        .or_else(|_| hklm.open_subkey("Software\\TMBilling"));
    if let Ok(subkey) = user_reg {
        if let Ok(user) = subkey.get_value::<String, _>("EmergencyUser") {
            let user_trimmed = user.trim().to_string();
            if !user_trimmed.is_empty() {
                reg_em_user = Some(to_sha256_hash(&user_trimmed));
            }
        }
        if let Ok(t) = subkey.get_value::<String, _>("EmergencyToken") {
            let t_trimmed = t.trim().to_string();
            if !t_trimmed.is_empty() {
                reg_em_token = Some(to_sha256_hash(&t_trimmed));
            }
        }
    }

    // 2. Baca dari config.ini lokal
    let mut ini_url = None;
    let mut ini_api_key = None;
    let mut ini_em_user = None;
    let mut ini_em_token = None;

    if let Ok(content) = fs::read_to_string("config.ini") {
        for line in content.lines() {
            let line = line.trim();
            if line.starts_with(';') || line.starts_with('#') || line.is_empty() {
                continue;
            }
            if let Some(pos) = line.find('=') {
                let key = line[..pos].trim().to_lowercase();
                let val = line[pos + 1..].trim().to_string();
                if key == "url" {
                    if !val.is_empty() {
                        ini_url = Some(val);
                    }
                } else if key == "apikey" || key == "api_key" {
                    if !val.is_empty() {
                        ini_api_key = Some(val);
                    }
                } else if key == "emergencyuser" || key == "emergency_user" {
                    if !val.is_empty() {
                        ini_em_user = Some(to_sha256_hash(&val));
                    }
                } else if key == "emergencytoken" || key == "emergency_token" {
                    if !val.is_empty() {
                        ini_em_token = Some(to_sha256_hash(&val));
                    }
                }
            }
        }
    }

    // 3. Priority: REG > INI (Registry sumber kebenaran)
    let url = reg_url
        .or(ini_url)
        .unwrap_or_else(|| "http://127.0.0.1:7015".to_string());
    let api_key = reg_api_key.or(ini_api_key).unwrap_or_default();
    let em_user = reg_em_user.or(ini_em_user).unwrap_or_default();
    let em_token = reg_em_token.or(ini_em_token).unwrap_or_default();

    // 4. Sinkronisasi: hanya tulis Url & ApiKey ke HKLM.
    // EmergencyUser/Token TIDAK ditimpa — sudah diset oleh write_config.ps1 dalam format SHA256.
    // Jangan menimpa config.ini milik client Tauri saat sinkronisasi.
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    if let Ok(subkey) = hklm.create_subkey("Software\\TMBilling") {
        let _ = subkey.set_value("Url", &url);
        let _ = subkey.set_value("ApiKey", &api_key);
        // EmergencyUser & EmergencyToken sengaja tidak ditulis ulang di sini
    }

    (url, api_key, em_user, em_token)
}
