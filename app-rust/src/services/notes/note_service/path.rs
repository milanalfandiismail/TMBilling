use std::fs;
use std::path::PathBuf;

use crate::state::AppState;

use super::NoteError;

/// Direktori catatan; `TM_NOTES_DIR` dipakai sandbox E2E.
pub fn notes_dir(st: &AppState) -> PathBuf {
    let dir = match std::env::var("TM_NOTES_DIR") {
        Ok(v) if !v.trim().is_empty() => PathBuf::from(v),
        _ => st.cfg.notes_dir.clone(),
    };
    let _ = fs::create_dir_all(&dir);
    dir
}

pub fn sanitize(name: &str) -> String {
    let base = nama_basename(name.trim());
    let bersih: String = base
        .chars()
        .map(|c| match c {
            '\\' | '/' | '*' | '?' | ':' | '"' | '<' | '>' | '|' => '_',
            _ => c,
        })
        .collect::<String>()
        .replace("..", "_");
    let bersih = bersih.trim().to_string();
    let stamped = format!("catatan_{}", chrono::Utc::now().timestamp());
    let mut hasil = if bersih.is_empty() || bersih == ".txt" {
        stamped
    } else {
        bersih
    };
    if !hasil.to_lowercase().ends_with(".txt") {
        hasil.push_str(".txt");
    }
    hasil
}

fn nama_basename(raw: &str) -> &str {
    raw.rsplit(['/', '\\']).next().unwrap_or(raw)
}

pub fn validate_path(st: &AppState, filename: &str) -> Result<PathBuf, NoteError> {
    let raw = filename.trim();
    if raw.is_empty() || raw.contains("..") || raw.starts_with('/') || raw.starts_with('\\') {
        return Err(NoteError::baru(
            400,
            "Akses tidak sah: Nama berkas tidak valid atau mencoba traversal!",
        ));
    }
    let base = nama_basename(raw);
    if !base.to_lowercase().ends_with(".txt") || base.len() <= 4 {
        return Err(NoteError::baru(
            400,
            "Nama Catatan harus memiliki ekstensi .txt",
        ));
    }
    let dir = notes_dir(st);
    let target = dir.join(base);
    if target.parent() != Some(dir.as_path()) {
        return Err(NoteError::baru(
            400,
            "Akses tidak sah: Path berada di luar direktori catatan!",
        ));
    }
    let dir_canon = fs::canonicalize(&dir).unwrap_or_else(|_| dir.clone());
    if target.exists() {
        let canon = fs::canonicalize(&target).map_err(|e| NoteError::baru(400, e.to_string()))?;
        if !canon.starts_with(&dir_canon) {
            return Err(NoteError::baru(
                400,
                "Akses tidak sah: Path berada di luar direktori catatan!",
            ));
        }
        return Ok(canon);
    }
    if fs::symlink_metadata(&target).is_ok() {
        return Err(NoteError::baru(
            400,
            "Akses tidak sah: Path berada di luar direktori catatan!",
        ));
    }
    Ok(target)
}
