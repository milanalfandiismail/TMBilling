use std::path::Path;

use anyhow::Result;

const SKIP: [&str; 3] = [".env", "instance", "backups"];

pub(super) fn tukar(staging: &Path, root: &Path) -> Result<()> {
    for entry in std::fs::read_dir(staging)? {
        let entry = entry?;
        let nama = entry.file_name().to_string_lossy().to_string();
        if SKIP.contains(&nama.as_str()) {
            continue;
        }
        let src = entry.path();
        let dst = root.join(&nama);
        if src.is_dir() {
            gabung(&src, &dst)?;
        } else {
            timpa_file(&src, &dst)?;
        }
    }
    Ok(())
}

/// Gabungkan direktori staging ke tujuan tanpa menghapus berkas lama yang tidak ada di paket
/// (misalnya `app/static/uploads`).
fn gabung(src: &Path, dst: &Path) -> Result<()> {
    std::fs::create_dir_all(dst)?;
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let asal = entry.path();
        let tujuan = dst.join(entry.file_name());
        if asal.is_dir() {
            gabung(&asal, &tujuan)?;
        } else {
            timpa_file(&asal, &tujuan)?;
        }
    }
    Ok(())
}

fn timpa_file(src: &Path, dst: &Path) -> Result<()> {
    if let Some(parent) = dst.parent() {
        std::fs::create_dir_all(parent)?;
    }
    if dst.exists() {
        std::fs::remove_file(dst)?;
    }
    std::fs::rename(src, dst)?;
    Ok(())
}
