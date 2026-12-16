use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

use crate::state::AppState;

use super::path::{notes_dir, sanitize, validate_path};
use super::pinned::{judul, pinned_set, save_pinned};
use super::read::get;
use super::{tidak_ada, NoteError};

fn unik(dir: &Path, base: &str) -> Result<(String, PathBuf), NoteError> {
    let stem = judul(base);
    let mut candidate = base.to_string();
    let mut counter = 1;
    loop {
        let path = dir.join(&candidate);
        match fs::OpenOptions::new()
            .create_new(true)
            .write(true)
            .open(&path)
        {
            Ok(_) => return Ok((candidate, path)),
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {
                candidate = format!("{stem}_{counter}.txt");
                counter += 1;
            }
            Err(e) => return Err(NoteError::baru(500, e.to_string())),
        }
    }
}

pub fn create(st: &AppState, title: &str, content: &str) -> Result<serde_json::Value, NoteError> {
    let dir = notes_dir(st);
    let base = sanitize(title);
    let (_nama, path) = unik(&dir, &base)?;
    fs::write(&path, content).map_err(|e| NoteError::baru(500, e.to_string()))?;
    let nama = path
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .to_string();
    get(st, &nama)
}

pub fn save(
    st: &AppState,
    filename: &str,
    content: &str,
    new_title: Option<&str>,
) -> Result<serde_json::Value, NoteError> {
    let path = validate_path(st, filename)?;
    if !path.exists() {
        return create(st, new_title.unwrap_or(filename), content);
    }
    let dir = notes_dir(st);
    let mut target = path.clone();
    let mut nama = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| filename.to_string());
    if let Some(t) = new_title.filter(|t| !t.trim().is_empty()) {
        let desired = sanitize(t);
        if desired != nama {
            let lama = nama.clone();
            let (nama_baru, target_baru) = unik(&dir, &desired)?;
            fs::rename(&path, &target_baru).map_err(|e| NoteError::baru(500, e.to_string()))?;
            let mut pinned = pinned_set(&dir);
            if pinned.iter().any(|p| p == &lama) {
                pinned.retain(|p| p != &lama);
                pinned.push(nama_baru.clone());
                save_pinned(&dir, pinned);
            }
            nama = nama_baru;
            target = target_baru;
        }
    }
    let mut file = fs::File::create(&target).map_err(|e| NoteError::baru(500, e.to_string()))?;
    file.write_all(content.as_bytes())
        .map_err(|e| NoteError::baru(500, e.to_string()))?;
    get(st, &nama)
}

pub fn delete(st: &AppState, filename: &str) -> Result<(), NoteError> {
    let path = validate_path(st, filename)?;
    if !path.exists() {
        return Err(tidak_ada(filename));
    }
    let nama = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| filename.to_string());
    fs::remove_file(&path).map_err(|e| NoteError::baru(500, e.to_string()))?;
    let dir = notes_dir(st);
    let mut pinned = pinned_set(&dir);
    if pinned.iter().any(|p| p == &nama) {
        pinned.retain(|p| p != &nama);
        save_pinned(&dir, pinned);
    }
    Ok(())
}

pub fn duplicate(st: &AppState, filename: &str) -> Result<serde_json::Value, NoteError> {
    let sumber = get(st, filename)?;
    let judul_lama = sumber["title"].as_str().unwrap_or(filename);
    let isi = sumber["content"].as_str().unwrap_or("");
    create(st, &format!("{judul_lama} (Salinan)"), isi)
}
