use super::config::load_config;
use super::TOKEN_FILE;
use serde::Deserialize;
use std::env;
use std::fs::File;
use std::io::{Read, Write};

#[derive(Deserialize)]
struct TokenResponse {
    uninstall_token: String,
}

// Sinkronisasi token dinamis dari server Flask ke Folder Temp lokal
pub(super) fn sync_uninstall_token() {
    let (server_url, api_key, _, _) = load_config();
    let target_endpoint = format!(
        "{}/api/v1/kasir/settings/uninstall-token/client",
        server_url.trim_end_matches('/')
    );

    let resp = ureq::get(&target_endpoint)
        .set("X-Client-Key", &api_key)
        .call();

    if let Ok(response) = resp {
        if let Ok(res_data) = response.into_json::<TokenResponse>() {
            // Simpan uninstall token dari Flask ke temp file
            let mut temp_path = env::temp_dir();
            temp_path.push("tmb_uninstall.token");
            if let Ok(mut file) = File::create(temp_path) {
                let _ = write!(file, "{}", res_data.uninstall_token.trim());
            }
        }
    }
}

// Membaca uninstall token pembanding dari Folder Temp
fn get_uninstall_token_from_temp() -> Option<String> {
    let mut temp_path = env::temp_dir();
    temp_path.push("tmb_uninstall.token");

    if let Ok(mut file) = File::open(temp_path) {
        let mut contents = String::new();
        if file.read_to_string(&mut contents).is_ok() {
            let clean = contents.trim().to_string();
            if !clean.is_empty() {
                return Some(clean);
            }
        }
    }
    None
}

// Token stop hanya sah bila berasal dari server; tidak ada fallback.
pub(super) fn token_matches(content: &str, token: Option<&str>) -> bool {
    match token {
        Some(t) if !t.is_empty() => content == t,
        _ => false,
    }
}

pub(super) fn check_stop_token() -> bool {
    let mut possible_paths = Vec::new();
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        possible_paths.push(exe_dir.join(TOKEN_FILE));
    }
    possible_paths.extend([
        std::path::PathBuf::from(TOKEN_FILE),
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
            if let Ok(mut file) = File::open(&p) {
                let mut contents = String::new();
                if file.read_to_string(&mut contents).is_ok() {
                    let clean_content = contents.trim();
                    if token_matches(clean_content, get_uninstall_token_from_temp().as_deref()) {
                        return true;
                    }
                }
            }
        }
    }
    false
}
