use serde_json::json;
use std::fs;

use crate::state::AppState;

use super::path::{notes_dir, validate_path};
use super::pinned::{judul, mtime, pinned_set, save_pinned};
use super::{tidak_ada, NoteError};

pub fn list(st: &AppState, q: Option<&str>) -> Vec<serde_json::Value> {
    let dir = notes_dir(st);
    let pinned = pinned_set(&dir);
    let cari = q.map(|s| s.trim().to_lowercase()).filter(|s| !s.is_empty());
    let mut items: Vec<(bool, f64, serde_json::Value)> = Vec::new();
    let Ok(entries) = fs::read_dir(&dir) else {
        return Vec::new();
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let nama = entry.file_name().to_string_lossy().to_string();
        if !path.is_file() || !nama.to_lowercase().ends_with(".txt") {
            continue;
        }
        let isi = fs::read_to_string(&path).unwrap_or_default();
        let judul_note = judul(&nama);
        if let Some(q) = &cari {
            if !judul_note.to_lowercase().contains(q) && !isi.to_lowercase().contains(q) {
                continue;
            }
        }
        let (updated_at, ts) = mtime(&path);
        let size = fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
        let is_pinned = pinned.contains(&nama);
        items.push((
            is_pinned,
            ts,
            json!({
                "filename": nama,
                "title": judul_note,
                "size": size,
                "updated_at": updated_at,
                "updated_timestamp": ts,
                "preview": isi.chars().take(160).collect::<String>().trim(),
                "is_pinned": is_pinned,
            }),
        ));
    }
    items.sort_by_key(|b| std::cmp::Reverse(b.0));
    items.sort_by(|a, b| {
        if a.0 == b.0 {
            b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal)
        } else {
            a.0.cmp(&b.0).reverse()
        }
    });
    items.into_iter().map(|(_, _, v)| v).collect()
}

pub fn get(st: &AppState, filename: &str) -> Result<serde_json::Value, NoteError> {
    let path = validate_path(st, filename)?;
    if !path.exists() {
        return Err(tidak_ada(filename));
    }
    let isi = fs::read_to_string(&path).map_err(|e| NoteError::baru(500, e.to_string()))?;
    let nama = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| filename.to_string());
    let (updated_at, ts) = mtime(&path);
    let size = fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
    let pinned = pinned_set(&notes_dir(st)).contains(&nama);
    Ok(json!({
        "filename": nama,
        "title": judul(&nama),
        "content": isi,
        "size": size,
        "updated_at": updated_at,
        "updated_timestamp": ts,
        "is_pinned": pinned,
    }))
}

pub fn toggle_pin(st: &AppState, filename: &str) -> Result<serde_json::Value, NoteError> {
    let path = validate_path(st, filename)?;
    if !path.exists() {
        return Err(tidak_ada(filename));
    }
    let nama = path
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .to_string();
    let dir = notes_dir(st);
    let mut pinned = pinned_set(&dir);
    let is_pinned = if let Some(pos) = pinned.iter().position(|p| p == &nama) {
        pinned.remove(pos);
        false
    } else {
        pinned.push(nama.clone());
        true
    };
    save_pinned(&dir, pinned);
    Ok(json!({"filename": nama, "is_pinned": is_pinned}))
}
