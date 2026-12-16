use super::config::load_config;
use super::crypto::sha256_hex;

pub(crate) fn get_uninstall_token_from_temp() -> String {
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

pub(crate) fn check_stop_token_monitor() -> bool {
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
