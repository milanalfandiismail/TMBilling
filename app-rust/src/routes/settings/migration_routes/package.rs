use crate::state::AppState;
use std::path::{Path, PathBuf};
use std::sync::Arc;

pub(super) fn paket_path(root: &Path) -> PathBuf {
    root.join("instance").join("temp_update.zip")
}

pub(super) struct PaketSementara {
    path: PathBuf,
    keep: bool,
}

impl PaketSementara {
    pub(super) fn baru(path: PathBuf) -> Self {
        Self { path, keep: false }
    }

    pub(super) fn pertahankan(&mut self) {
        self.keep = true;
    }
}

impl Drop for PaketSementara {
    fn drop(&mut self) {
        if !self.keep {
            let _ = std::fs::remove_file(&self.path);
        }
    }
}

fn hapus_paket(path: &Path) {
    let _ = std::fs::remove_file(path);
}

pub(super) fn validasi_paket(path: &Path) -> Result<(), String> {
    let check = std::fs::File::open(path)
        .map_err(|e| e.to_string())
        .and_then(|f| {
            zip::ZipArchive::new(f).map_err(|_| "Berkas ZIP bukan format ZIP valid".to_string())
        });
    let mut zip = match check {
        Ok(z) => z,
        Err(e) => {
            hapus_paket(path);
            return Err(e);
        }
    };
    const MAX_UNCOMPRESSED_TOTAL: u64 = 500 * 1024 * 1024; // 500 MB
    let mut total_uncompressed: u64 = 0;
    let mut valid = false;

    for i in 0..zip.len() {
        let entry = match zip.by_index(i) {
            Ok(e) => e,
            Err(e) => {
                hapus_paket(path);
                return Err(format!("Gagal membaca entri ZIP: {e}"));
            }
        };
        if entry.enclosed_name().is_none() {
            hapus_paket(path);
            return Err("Berkas ZIP terdeteksi mengandung path traversal (Zip Slip)".into());
        }
        total_uncompressed += entry.size();
        if total_uncompressed > MAX_UNCOMPRESSED_TOTAL {
            hapus_paket(path);
            return Err("Ukuran dekompresi paket melebihi batas maksimum 500MB (Zip Bomb)".into());
        }
        let n = entry.name();
        if n.starts_with("app/") || n.starts_with("install_scripts/") || n.starts_with("app-rust/")
        {
            valid = true;
        }
    }

    if !valid {
        hapus_paket(path);
        return Err("Berkas ZIP bukan paket rilis TMBilling yang valid".into());
    }
    Ok(())
}

/// Jalankan validasi ZIP di luar runtime async.
pub(super) async fn validasi_paket_async(st: &AppState) -> Result<(), String> {
    let path = paket_path(&st.cfg.root);
    tokio::task::spawn_blocking(move || validasi_paket(&path))
        .await
        .map_err(|e| e.to_string())?
}

/// Jalankan penerap pembaruan dari salinan biner di %TEMP%, lalu hentikan proses ini.
pub(super) fn mulai_pembaruan(
    st: &Arc<AppState>,
    guard: crate::utils::idempotency::IdempotencyGuard,
) {
    let (zip, root) = crate::update::coords(st);
    if let Err(e) = crate::update::spawn_apply(&zip, &root) {
        tracing::warn!("gagal menjalankan penerap pembaruan: {e}");
        return;
    }
    tokio::spawn(async move {
        let _guard = guard;
        tokio::time::sleep(std::time::Duration::from_millis(500)).await;
        std::process::exit(0);
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn temp_root(tag: &str) -> std::path::PathBuf {
        let root = std::env::temp_dir().join(format!("tmbilling_pkg_{}_{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        std::fs::create_dir_all(root.join("instance")).unwrap();
        root
    }

    #[test]
    fn validasi_menolak_non_zip_dan_menghapus_file() {
        let root = temp_root("nonzip");
        let path = paket_path(&root);
        std::fs::write(&path, b"bukan zip").unwrap();
        assert!(validasi_paket(&path).is_err());
        assert!(!path.exists());
        let _ = std::fs::remove_dir_all(root);
    }

    #[test]
    fn validasi_menerima_zip_dengan_prefix_app() {
        let root = temp_root("zip");
        let path = paket_path(&root);
        let file = std::fs::File::create(&path).unwrap();
        let mut zip = zip::ZipWriter::new(file);
        zip.start_file("app/dummy.txt", zip::write::SimpleFileOptions::default())
            .unwrap();
        zip.write_all(b"ok").unwrap();
        zip.finish().unwrap();
        assert!(validasi_paket(&path).is_ok());
        let _ = std::fs::remove_dir_all(root);
    }

    #[test]
    fn paket_sementara_menghapus_file_saat_drop() {
        let root = temp_root("guard_drop");
        let path = paket_path(&root);
        std::fs::write(&path, b"x").unwrap();
        {
            let _guard = PaketSementara::baru(path.clone());
        }
        assert!(!path.exists());
        let _ = std::fs::remove_dir_all(root);
    }

    #[test]
    fn mulai_pembaruan_menerima_guard_idempotensi() {
        let _: fn(&Arc<AppState>, crate::utils::idempotency::IdempotencyGuard) = mulai_pembaruan;
    }

    #[test]
    fn paket_sementara_pertahankan_tidak_menghapus() {
        let root = temp_root("guard_keep");
        let path = paket_path(&root);
        std::fs::write(&path, b"x").unwrap();
        {
            let mut guard = PaketSementara::baru(path.clone());
            guard.pertahankan();
        }
        assert!(path.exists());
        let _ = std::fs::remove_file(&path);
        let _ = std::fs::remove_dir_all(root);
    }
}
