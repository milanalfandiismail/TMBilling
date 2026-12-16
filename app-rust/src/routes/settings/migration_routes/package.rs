use crate::state::AppState;
use std::sync::Arc;

pub(super) fn tulis_paket(root: &std::path::Path, payload: &[u8]) -> Result<(), String> {
    let path = root.join("instance").join("temp_update.zip");
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    std::fs::write(&path, payload).map_err(|e| e.to_string())?;
    let check = std::fs::File::open(&path)
        .map_err(|e| e.to_string())
        .and_then(|f| {
            zip::ZipArchive::new(f).map_err(|_| "Berkas ZIP bukan format ZIP valid".to_string())
        });
    let mut zip = match check {
        Ok(z) => z,
        Err(e) => {
            let _ = std::fs::remove_file(&path);
            return Err(e);
        }
    };
    const MAX_UNCOMPRESSED_TOTAL: u64 = 500 * 1024 * 1024; // 500 MB
    let mut total_uncompressed: u64 = 0;
    let mut valid = false;

    for i in 0..zip.len() {
        let entry = zip.by_index(i).map_err(|e| {
            let _ = std::fs::remove_file(&path);
            format!("Gagal membaca entri ZIP: {e}")
        })?;

        if entry.enclosed_name().is_none() {
            let _ = std::fs::remove_file(&path);
            return Err("Berkas ZIP terdeteksi mengandung path traversal (Zip Slip)".into());
        }

        total_uncompressed += entry.size();
        if total_uncompressed > MAX_UNCOMPRESSED_TOTAL {
            let _ = std::fs::remove_file(&path);
            return Err("Ukuran dekompresi paket melebihi batas maksimum 500MB (Zip Bomb)".into());
        }

        let n = entry.name();
        if n.starts_with("app/") || n.starts_with("install_scripts/") || n.starts_with("app-rust/")
        {
            valid = true;
        }
    }

    if !valid {
        let _ = std::fs::remove_file(&path);
        return Err("Berkas ZIP bukan paket rilis TMBilling yang valid".into());
    }
    Ok(())
}

/// Jalankan penulisan dan validasi ZIP di luar runtime async.
pub(super) async fn tulis_paket_async(st: &AppState, payload: Vec<u8>) -> Result<(), String> {
    let root = st.cfg.root.clone();
    tokio::task::spawn_blocking(move || tulis_paket(&root, &payload))
        .await
        .map_err(|e| e.to_string())?
}

/// Jalankan penerap pembaruan dari salinan biner di %TEMP%, lalu hentikan proses ini.
pub(super) fn mulai_pembaruan(st: &Arc<AppState>) {
    let (zip, root) = crate::update::coords(st);
    if let Err(e) = crate::update::spawn_apply(&zip, &root) {
        tracing::warn!("gagal menjalankan penerap pembaruan: {e}");
        return;
    }
    tokio::spawn(async {
        tokio::time::sleep(std::time::Duration::from_millis(500)).await;
        std::process::exit(0);
    });
}
