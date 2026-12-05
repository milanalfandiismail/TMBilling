use super::*;

pub(super) fn obfuscate(input: &str) -> String {
    let key = b"TMBillingSecretKey2026SecureObfuscation";
    let hex_chars: Vec<String> = input.as_bytes().iter().enumerate().map(|(i, &b)| {
        format!("{:02x}", b ^ key[i % key.len()])
    }).collect();
    hex_chars.join("")
}

pub(super) fn deobfuscate(hex_input: &str) -> String {
    let key = b"TMBillingSecretKey2026SecureObfuscation";
    let mut bytes = Vec::new();
    for i in (0..hex_input.len()).step_by(2) {
        if i + 2 <= hex_input.len() {
            if let Ok(b) = u8::from_str_radix(&hex_input[i..i+2], 16) {
                bytes.push(b ^ key[(i/2) % key.len()]);
            }
        }
    }
    String::from_utf8(bytes).unwrap_or_default()
}

pub(super) fn is_obfuscated(input: &str) -> bool {
    let input = input.trim();
    if input.is_empty() || input.len() % 2 != 0 {
        return false;
    }
    if !input.chars().all(|c| c.is_ascii_hexdigit()) {
        return false;
    }
    let deobf = deobfuscate(input);
    if deobf.is_empty() {
        return false;
    }
    deobf.chars().all(|c| c.is_ascii() && !c.is_control())
}

pub(super) fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    format!("{:x}", hasher.finalize())
}

pub(super) fn to_sha256_hash(val: &str) -> String {
    let val = val.trim();
    if val.len() == 64 && val.chars().all(|c| c.is_ascii_hexdigit()) {
        val.to_lowercase()
    } else if is_obfuscated(val) {
        let deobf = deobfuscate(val);
        sha256_hex(&deobf)
    } else {
        sha256_hex(val)
    }
}

// =========================================================================
// 5. CONFIGURATION LOADER (Registry Primary, config.ini Fallback & Auto-Sync)
// =========================================================================
pub(super) fn load_config() -> (String, String, String, String) {
    let mut reg_url = None;
    let mut reg_api_key = None;
    let mut reg_em_user = None;
    let mut reg_em_token = None;

    // 1. Coba baca dari Registry (HKLM dulu, fallback ke HKCU)
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let reg_subkey = hklm.open_subkey("Software\\TMBilling").or_else(|_| hkcu.open_subkey("Software\\TMBilling"));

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

    // 2. Baca dari config.ini lokal
    let mut ini_url = None;
    let mut ini_api_key = None;
    let mut ini_em_user = None;
    let mut ini_em_token = None;
    let mut ini_api_key_is_plain = false;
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
    let url = ini_url.clone().or(reg_url).unwrap_or_else(|| "http://127.0.0.1:7015".to_string());
    
    let api_key = if ini_api_key_is_plain {
        ini_api_key.or(reg_api_key).unwrap_or_else(|| "TM2026QWERTY-api-key".to_string())
    } else {
        reg_api_key.or(ini_api_key).unwrap_or_else(|| "TM2026QWERTY-api-key".to_string())
    };

    let em_user = reg_em_user.or(ini_em_user).unwrap_or_default();
    let em_token = reg_em_token.or(ini_em_token).unwrap_or_default();

    (url, api_key, em_user, em_token)
}

pub(super) fn get_cached_config() -> (String, String, String, String) {
    if let Ok(guard) = CACHED_CONFIG.read() {
        if let Some(cfg) = &*guard {
            return (cfg.server_base_url.clone(), cfg.api_key.clone(), cfg.em_user.clone(), cfg.em_token.clone());
        }
    }
    let (url, key, u, t) = load_config();
    if let Ok(mut guard) = CACHED_CONFIG.write() {
        *guard = Some(ClientConfig {
            server_base_url: url.clone(),
            api_key: key.clone(),
            em_user: u.clone(),
            em_token: t.clone(),
        });
    }
    (url, key, u, t)
}

pub(super) fn get_uninstall_token_from_temp() -> String {
    use std::io::Read;
    let mut temp_path = std::env::temp_dir();
    temp_path.push("tmb_uninstall.token");
    
    if let Ok(mut file) = std::fs::File::open(temp_path) {
        let mut contents = String::new();
        if file.read_to_string(&mut contents).is_ok() {
            let clean = contents.trim().to_string();
            if !clean.is_empty() {
                return clean;
            }
        }
    }
    "TM_UNINSTALL_SAFE_2026".to_string()
}

pub(super) fn check_stop_token_monitor() -> bool {
    let mut possible_paths = Vec::new();
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        possible_paths.push(exe_dir.join("stop.token"));
    }
    possible_paths.extend([
        std::path::PathBuf::from("stop.token"),
        std::path::PathBuf::from(r"C:\TMBILLING\stop.token"),
    ]);
    if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        possible_paths.push(
            std::path::PathBuf::from(localappdata)
                .join("TMBilling")
                .join("stop.token"),
        );
    }

    for p in possible_paths {
        if p.exists() {
            use std::io::Read;
            if let Ok(mut file) = std::fs::File::open(&p) {
                let mut contents = String::new();
                if file.read_to_string(&mut contents).is_ok() {
                    let clean_content = contents.trim();
                    let secret_token = get_uninstall_token_from_temp();
                    if clean_content == secret_token {
                        return true;
                    }

                    // Cek juga kecocokan dengan token darurat (Emergency Token) via SHA-256 hash atau direct match
                    let (_, _, _, em_token) = load_config();
                    let clean_hash = sha256_hex(clean_content);
                    if clean_hash.eq_ignore_ascii_case(&em_token.trim()) || clean_content == em_token.trim() {
                        return true;
                    }
                }
            }
        }
    }
    false
}

