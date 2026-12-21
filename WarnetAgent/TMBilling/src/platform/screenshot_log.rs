use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

fn path_log() -> PathBuf {
    if let Some(local) = std::env::var_os("LOCALAPPDATA") {
        if !local.is_empty() {
            return PathBuf::from(local).join("TMBilling").join("screenshot.txt");
        }
    }
    if let Some(temp) = std::env::var_os("TEMP") {
        if !temp.is_empty() {
            return PathBuf::from(temp).join("screenshot.txt");
        }
    }
    PathBuf::from("screenshot.txt")
}

pub(crate) fn catat(pesan: &str) {
    eprintln!("[screenshot] {pesan}");
    let path = path_log();
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let epoch = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&path) {
        let _ = writeln!(file, "[{epoch}] {pesan}");
    }
}
