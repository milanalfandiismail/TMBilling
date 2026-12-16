use anyhow::Result;
use rand::Rng;
use std::fs;
use std::path::Path;

const INSECURE_DEFAULT: &str = "tm-billing-secret-key-default-2026";

/// Tulis satu key ke `.env`, mempertahankan baris lain.
pub fn write_env_value(root: &Path, key: &str, value: &str) -> std::io::Result<()> {
    if key.contains('\n') || key.contains('\r') || value.contains('\n') || value.contains('\r') {
        return Err(std::io::Error::new(
            std::io::ErrorKind::InvalidInput,
            "Key atau value tidak boleh mengandung karakter newline",
        ));
    }
    let path = root.join(".env");
    let content = fs::read_to_string(&path).unwrap_or_default();
    let mut lines: Vec<String> = content.lines().map(str::to_string).collect();
    let prefix = format!("{key}=");
    match lines
        .iter()
        .position(|l| l.trim_start().starts_with(&prefix))
    {
        Some(i) => lines[i] = format!("{key}={value}"),
        None => lines.push(format!("{key}={value}")),
    }
    fs::write(&path, lines.join("\n") + "\n")
}

pub(super) fn read_env(path: &Path) -> Vec<(String, String)> {
    let Ok(text) = fs::read_to_string(path) else {
        return Vec::new();
    };
    text.lines()
        .filter_map(|line| {
            let line = line.trim();
            if line.is_empty() || line.starts_with('#') {
                return None;
            }
            let (k, v) = line.split_once('=')?;
            Some((
                k.trim().to_string(),
                v.trim().trim_matches('"').trim_matches('\'').to_string(),
            ))
        })
        .collect()
}

pub(super) fn env_get(env: &[(String, String)], key: &str) -> Option<String> {
    std::env::var(key)
        .ok()
        .filter(|v| !v.trim().is_empty())
        .or_else(|| env.iter().find(|(k, _)| k == key).map(|(_, v)| v.clone()))
        .filter(|v| !v.trim().is_empty())
}

/// Ambil `SECRET_KEY` yang ada; bila kosong/default, buat baru dan tulis balik ke `.env`.
pub(super) fn get_or_create_secret_key(root: &Path, env: &[(String, String)]) -> Result<String> {
    let existing = env_get(env, "SECRET_KEY").filter(|v| v != INSECURE_DEFAULT);
    if let Some(key) = existing {
        return Ok(key);
    }

    let key = rand::rng()
        .sample_iter(rand::distr::Alphanumeric)
        .take(64)
        .map(char::from)
        .collect::<String>();
    let path = root.join(".env");
    let content = fs::read_to_string(&path).unwrap_or_default();
    let mut lines: Vec<String> = content.lines().map(str::to_string).collect();
    match lines
        .iter()
        .position(|l| l.trim_start().starts_with("SECRET_KEY="))
    {
        Some(i) => lines[i] = format!("SECRET_KEY={key}"),
        None => lines.push(format!("SECRET_KEY={key}")),
    }
    // Gagal menulis .env tidak boleh menjatuhkan server: kunci tetap dipakai di memori proses.
    if let Err(e) = fs::write(&path, lines.join("\n") + "\n") {
        tracing::warn!("gagal menulis SECRET_KEY ke .env: {e}");
    }
    Ok(key)
}
