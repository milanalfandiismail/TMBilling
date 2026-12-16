use std::fs;
use std::path::{Path, PathBuf};

fn pinned_path(dir: &Path) -> PathBuf {
    dir.join(".pinned.json")
}

pub(super) fn pinned_set(dir: &Path) -> Vec<String> {
    fs::read_to_string(pinned_path(dir))
        .ok()
        .and_then(|raw| serde_json::from_str::<Vec<String>>(&raw).ok())
        .unwrap_or_default()
}

pub(super) fn save_pinned(dir: &Path, mut list: Vec<String>) {
    list.sort();
    let _ = fs::write(
        pinned_path(dir),
        serde_json::to_string_pretty(&list).unwrap_or_default(),
    );
}

pub(super) fn mtime(path: &Path) -> (String, f64) {
    let meta = fs::metadata(path).ok();
    let size = meta.as_ref().map(|m| m.len()).unwrap_or(0);
    let _ = size;
    let modified = meta.and_then(|m| m.modified().ok());
    let dt: chrono::DateTime<chrono::Local> = modified
        .map(chrono::DateTime::from)
        .unwrap_or_else(chrono::Local::now);
    (
        dt.format("%Y-%m-%d %H:%M:%S").to_string(),
        dt.timestamp() as f64,
    )
}

pub(super) fn judul(nama: &str) -> String {
    nama.strip_suffix(".txt")
        .or_else(|| nama.strip_suffix(".TXT"))
        .unwrap_or(nama)
        .to_string()
}
