use std::fs;
use std::time::Duration;

use serde::Deserialize;
use winreg::enums::*;
use winreg::RegKey;

use crate::config::load_config;
use crate::crypto::to_sha256_hash;

#[derive(Deserialize)]
struct TokenResponse {
    uninstall_token: String,
}

// Memuat EmergencyToken luring (offline) secara aman dari Registry atau config.ini
pub(crate) fn load_emergency_token_offline() -> String {
    let mut final_em_token = None;

    // 1. Coba baca dari Registry (HKLM dulu, fallback ke HKCU)
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let reg_subkey = hklm
        .open_subkey("Software\\TMBilling")
        .or_else(|_| hkcu.open_subkey("Software\\TMBilling"));

    if let Ok(subkey) = reg_subkey {
        if let Ok(t) = subkey.get_value::<String, _>("EmergencyToken") {
            let t_trimmed = t.trim().to_string();
            if !t_trimmed.is_empty() {
                final_em_token = Some(to_sha256_hash(&t_trimmed));
            }
        }
    }

    // 2. Fallback ke config.ini lokal jika registry tidak ada
    if final_em_token.is_none() {
        if let Ok(content) = fs::read_to_string("config.ini") {
            for line in content.lines() {
                let line = line.trim();
                if line.starts_with(';') || line.starts_with('#') || line.is_empty() {
                    continue;
                }
                if let Some(pos) = line.find('=') {
                    let key = line[..pos].trim().to_lowercase();
                    let val = line[pos + 1..].trim().to_string();
                    if key == "emergencytoken" || key == "emergency_token" {
                        final_em_token = Some(to_sha256_hash(&val));
                    }
                }
            }
        }
    }

    // Tanpa fallback default: token kosong = mode darurat dinonaktifkan (fail-closed)
    final_em_token.unwrap_or_default()
}

// Mengambil token uninstall aktif langsung dari Flask API secara real-time
pub(crate) fn fetch_uninstall_token_from_api() -> Result<String, String> {
    let (server_url, api_key) = load_config();
    let target_endpoint = format!(
        "{}/api/v1/kasir/settings/uninstall-token/client",
        server_url.trim_end_matches('/')
    );

    let resp = ureq::get(&target_endpoint)
        .set("X-Client-Key", &api_key)
        .timeout(Duration::from_secs(5))
        .call();

    match resp {
        Ok(response) => {
            if let Ok(res_data) = response.into_json::<TokenResponse>() {
                Ok(res_data.uninstall_token.trim().to_string())
            } else {
                Err("Gagal parsing data token dari API".to_string())
            }
        }
        Err(e) => Err(format!("Gagal menghubungi server Kasir: {}", e)),
    }
}
