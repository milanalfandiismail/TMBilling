//! Terapkan paket pembaruan (ZIP) lalu jalankan ulang server.
//!
//! Tukar berkas dijalankan dari salinan biner di `%TEMP%` agar biner yang sedang
//! dieksekusi tidak ikut tertimpa.

use std::path::{Path, PathBuf};

use anyhow::{anyhow, Context, Result};

const SKIP: [&str; 3] = [".env", "instance", "backups"];

pub fn coords(st: &crate::state::AppState) -> (PathBuf, PathBuf) {
    (
        st.cfg.root.join("instance").join("temp_update.zip"),
        st.cfg.root.clone(),
    )
}

/// Salin biner ke `%TEMP%`, jalankan mode `--apply-update`, lalu keluar.
pub fn spawn_apply(zip: &Path, root: &Path) -> Result<()> {
    let exe = std::env::current_exe()?;
    let salinan = std::env::temp_dir().join(format!("tmb_update_{}.exe", std::process::id()));
    std::fs::copy(&exe, &salinan).context("gagal menyalin biner ke %TEMP%")?;
    std::process::Command::new(&salinan)
        .arg("--apply-update")
        .arg(zip)
        .arg(root)
        .spawn()
        .context("gagal menjalankan penerap pembaruan")?;
    Ok(())
}

/// Mode `--apply-update`: ekstrak ZIP ke staging lalu tukar per entri top-level.
pub fn apply(zip: &Path, root: &Path) -> Result<()> {
    let staging = root.join("instance").join("staging_update");
    if staging.exists() {
        std::fs::remove_dir_all(&staging)?;
    }
    std::fs::create_dir_all(&staging)?;
    ekstrak(zip, &staging)?;
    tukar(&staging, root)?;
    let _ = std::fs::remove_dir_all(&staging);
    let _ = std::fs::remove_file(zip);
    println!("Pembaruan selesai dipasang di {}", root.display());
    Ok(())
}

const MAX_ENTRY_BYTES: u64 = 200 * 1024 * 1024; // 200 MB per file
const MAX_TOTAL_BYTES: u64 = 500 * 1024 * 1024; // 500 MB total

fn ekstrak(zip: &Path, tujuan: &Path) -> Result<()> {
    let file = std::fs::File::open(zip).context("paket pembaruan tidak bisa dibuka")?;
    let mut arsip =
        zip::ZipArchive::new(file).map_err(|e| anyhow!("paket bukan ZIP valid: {e}"))?;
    let mut total_bytes: u64 = 0;
    for i in 0..arsip.len() {
        let mut entri = arsip.by_index(i)?;
        let nama = match entri.enclosed_name() {
            Some(p) => p.to_path_buf(),
            None => continue,
        };
        let keluar = tujuan.join(&nama);
        if entri.is_dir() {
            std::fs::create_dir_all(&keluar)?;
            continue;
        }
        if let Some(parent) = keluar.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let mut out = std::fs::File::create(&keluar)?;
        use std::io::Read;
        let written = std::io::copy(&mut (&mut entri).take(MAX_ENTRY_BYTES + 1), &mut out)?;
        if written > MAX_ENTRY_BYTES {
            let _ = std::fs::remove_file(&keluar);
            return Err(anyhow!(
                "Ukuran berkas dalam paket pembaruan melebihi batas 200MB: {}",
                nama.display()
            ));
        }
        total_bytes += written;
        if total_bytes > MAX_TOTAL_BYTES {
            return Err(anyhow!(
                "Total ukuran dekompresi paket pembaruan melebihi batas 500MB"
            ));
        }
    }
    Ok(())
}

fn tukar(staging: &Path, root: &Path) -> Result<()> {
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

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn buat_zip(path: &Path, files: &[(&str, &[u8])]) {
        let file = std::fs::File::create(path).unwrap();
        let mut zip = zip::ZipWriter::new(file);
        let opts = zip::write::SimpleFileOptions::default();
        for (nama, isi) in files {
            zip.start_file(*nama, opts).unwrap();
            zip.write_all(isi).unwrap();
        }
        zip.finish().unwrap();
    }

    #[test]
    fn apply_mempertahankan_uploads_dan_env() {
        let root = std::env::temp_dir().join(format!(
            "tmb_update_test_{}_{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let upload = root.join("app").join("static").join("uploads").join("qris");
        std::fs::create_dir_all(&upload).unwrap();
        std::fs::create_dir_all(root.join("instance")).unwrap();
        std::fs::create_dir_all(root.join("backups")).unwrap();
        std::fs::write(upload.join("a.jpg"), b"gambar-lama").unwrap();
        std::fs::write(root.join(".env"), b"SECRET_KEY=asli\n").unwrap();
        std::fs::write(root.join("instance").join("warnet.db"), b"db-lama").unwrap();
        std::fs::write(root.join("backups").join("b.bak"), b"backup-lama").unwrap();
        std::fs::write(root.join("tmbilling-server.exe"), b"exe-lama").unwrap();

        let zip_path = root.join("instance").join("temp_update.zip");
        buat_zip(
            &zip_path,
            &[
                ("tmbilling-server.exe", b"exe-baru"),
                (
                    "app/services/server_monitor/TMLHMService.exe",
                    b"monitor-baru",
                ),
                (".env", b"SECRET_KEY=jahat\n"),
                ("instance/warnet.db", b"db-jahat"),
                ("backups/b.bak", b"backup-jahat"),
            ],
        );

        apply(&zip_path, &root).unwrap();

        assert_eq!(
            std::fs::read(root.join("tmbilling-server.exe")).unwrap(),
            b"exe-baru"
        );
        assert!(root
            .join("app")
            .join("services")
            .join("server_monitor")
            .join("TMLHMService.exe")
            .exists());
        assert_eq!(std::fs::read(upload.join("a.jpg")).unwrap(), b"gambar-lama");
        assert_eq!(std::fs::read(root.join(".env")).unwrap(), b"SECRET_KEY=asli\n");
        assert_eq!(
            std::fs::read(root.join("instance").join("warnet.db")).unwrap(),
            b"db-lama"
        );
        assert_eq!(
            std::fs::read(root.join("backups").join("b.bak")).unwrap(),
            b"backup-lama"
        );
        assert!(!root.join("instance").join("staging_update").exists());

        std::fs::remove_dir_all(&root).unwrap();
    }
}
