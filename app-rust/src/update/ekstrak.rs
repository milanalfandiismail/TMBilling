use std::path::Path;

use anyhow::{anyhow, Context, Result};

const MAX_ENTRY_BYTES: u64 = 200 * 1024 * 1024; // 200 MB per file
const MAX_TOTAL_BYTES: u64 = 500 * 1024 * 1024; // 500 MB total

pub(super) fn ekstrak(zip: &Path, tujuan: &Path) -> Result<()> {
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
