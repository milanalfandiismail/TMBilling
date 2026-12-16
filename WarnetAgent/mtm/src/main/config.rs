use serde::Deserialize;
use std::fs;
use std::time::Duration;
use winreg::enums::*;
use winreg::RegKey;

use super::crypto::{deobfuscate, is_obfuscated, to_sha256_hash};
use super::security::exe_dir;

#[derive(Deserialize)]
struct TokenResponse {
    uninstall_token: String,
}

// Memuat konfigurasi hibrida (Registry -> config.ini -> default)
// Jika terdeteksi plain-text, langsung dikonversi menjadi hash SHA-256 ter-obfuscate!
pub(super) fn load_config() -> (String, String, String, String) {
    let mut reg_url = None;
    let mut reg_api_key = None;
    let mut reg_em_user = None;
    let mut reg_em_token = None;

    // 1. Coba baca dari Registry (HKLM dulu, fallback ke HKCU)
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let reg_subkey = hklm
        .open_subkey("Software\\TMBilling")
        .or_else(|_| hkcu.open_subkey("Software\\TMBilling"));

    if let Ok(subkey) = reg_subkey {
        if let Ok(u) = subkey.get_value::<String, _>("Url") {
            if !u.trim().is_empty() {
                reg_url = Some(u);
            }
        }
        if let Ok(k) = subkey.get_value::<String, _>("ApiKey") {
            let k_trimmed = k.trim().to_string();
            if !k_trimmed.is_empty() {
                if is_obfuscated(&k_trimmed) {
                    reg_api_key = Some(deobfuscate(&k_trimmed));
                } else {
                    reg_api_key = Some(k_trimmed);
                }
            }
        }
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

    // 2. Baca dari config.ini lokal di C:\TMBILLING\config.ini
    let mut ini_url = None;
    let mut ini_api_key = None;
    let mut ini_em_user = None;
    let mut ini_em_token = None;
    let mut ini_api_key_is_plain = false;

    let local_cfg = exe_dir()
        .map(|d| d.join("config.ini"))
        .unwrap_or_else(|| std::path::PathBuf::from("C:\\TMBILLING\\config.ini"));
    if let Ok(content) =
        fs::read_to_string(&local_cfg).or_else(|_| fs::read_to_string("C:\\TMBILLING\\config.ini"))
    {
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
                        if is_obfuscated(&val) {
                            ini_api_key = Some(deobfuscate(&val));
                        } else {
                            ini_api_key = Some(val.clone());
                            ini_api_key_is_plain = true;
                        }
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

    // 3. Heuristic Gabungan Cerdas:
    let url = ini_url
        .clone()
        .or(reg_url)
        .unwrap_or_else(|| "http://127.0.0.1:7015".to_string());

    let api_key = if ini_api_key_is_plain {
        ini_api_key
            .or(reg_api_key)
            .unwrap_or_else(|| "TM2026QWERTY-api-key".to_string())
    } else {
        reg_api_key
            .or(ini_api_key)
            .unwrap_or_else(|| "TM2026QWERTY-api-key".to_string())
    };

    let em_user = reg_em_user.or(ini_em_user).unwrap_or_default();
    let em_token = reg_em_token.or(ini_em_token).unwrap_or_default();

    (url, api_key, em_user, em_token)
}

// Mengambil token uninstall aktif langsung dari Flask API secara real-time
pub(super) fn fetch_uninstall_token_from_api() -> Result<String, String> {
    let (server_url, api_key, _em_user, _em_token) = load_config();
    let target_endpoint = format!(
        "{}/api/v1/kasir/settings/uninstall-token/client",
        server_url.trim_end_matches('/')
    );

    let resp = ureq::get(&target_endpoint)
        .set("X-Client-Key", &api_key)
        .timeout(Duration::from_secs(4))
        .call();

    match resp {
        Ok(response) => {
            if let Ok(res_data) = response.into_json::<TokenResponse>() {
                Ok(res_data.uninstall_token.trim().to_string())
            } else {
                Err("Parse failed".to_string())
            }
        }
        Err(e) => Err(e.to_string()),
    }
}
