use std::fs;
use winreg::enums::*;
use winreg::RegKey;

use crate::crypto::{deobfuscate, is_obfuscated};

// Memuat konfigurasi hibrida (Registry -> config.ini -> default)
pub(crate) fn load_config() -> (String, String) {
    let mut final_url = None;
    let mut final_api_key = None;

    // 1. Coba baca dari Registry (HKLM dulu, fallback ke HKCU)
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let reg_subkey = hklm
        .open_subkey("Software\\TMBilling")
        .or_else(|_| hkcu.open_subkey("Software\\TMBilling"));

    if let Ok(subkey) = reg_subkey {
        if let Ok(u) = subkey.get_value::<String, _>("Url") {
            if !u.trim().is_empty() {
                final_url = Some(u);
            }
        }
        if let Ok(k) = subkey.get_value::<String, _>("ApiKey") {
            let k_trimmed = k.trim().to_string();
            if !k_trimmed.is_empty() {
                if is_obfuscated(&k_trimmed) {
                    final_api_key = Some(deobfuscate(&k_trimmed));
                } else {
                    final_api_key = Some(k_trimmed);
                }
            }
        }
    }

    // 2. Fallback ke config.ini lokal jika kosong
    if final_url.is_none() || final_api_key.is_none() {
        if let Ok(content) = fs::read_to_string("config.ini") {
            let mut ini_url = None;
            let mut ini_api_key = None;
            for line in content.lines() {
                let line = line.trim();
                if line.starts_with(';') || line.starts_with('#') || line.is_empty() {
                    continue;
                }
                if let Some(pos) = line.find('=') {
                    let key = line[..pos].trim().to_lowercase();
                    let val = line[pos + 1..].trim().to_string();
                    if key == "url" {
                        ini_url = Some(val);
                    } else if key == "apikey" || key == "api_key" {
                        if is_obfuscated(&val) {
                            ini_api_key = Some(deobfuscate(&val));
                        } else {
                            ini_api_key = Some(val);
                        }
                    }
                }
            }
            if final_url.is_none() {
                final_url = ini_url;
            }
            if final_api_key.is_none() {
                final_api_key = ini_api_key;
            }
        }
    }

    // 3. Fallback nilai default mutlak jika benar-benar kosong
    let url = final_url.unwrap_or_else(|| "http://127.0.0.1:7015".to_string());
    let api_key = final_api_key.unwrap_or_else(|| "TM2026QWERTY-api-key".to_string());

    (url, api_key)
}
