use std::path::{Path, PathBuf};

use anyhow::{Context, Result};

use super::ekstrak::ekstrak;
use super::tukar::tukar;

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
