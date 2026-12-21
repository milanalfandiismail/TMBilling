use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

use anyhow::{Context, Result};

use super::ekstrak::ekstrak;
use super::lhm;
use super::tukar::tukar;

const BATAS_TUNGGU_KUNCI: Duration = Duration::from_secs(10);
const JEDA_TUNGGU_KUNCI: Duration = Duration::from_millis(100);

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
    apply_dengan(zip, root, &mut lhm::SistemNyata)
}

pub(super) fn apply_dengan<S: lhm::Sistem>(zip: &Path, root: &Path, sistem: &mut S) -> Result<()> {
    let staging = root.join("instance").join("staging_update");
    let hasil = (|| -> Result<()> {
        if staging.exists() {
            std::fs::remove_dir_all(&staging)?;
        }
        std::fs::create_dir_all(&staging)?;
        ekstrak(zip, &staging)?;
        let lhm_aktif = lhm::hentikan(&staging, sistem);
        let hasil_tukar = tukar(&staging, root);
        if lhm_aktif {
            lhm::mulai(root, sistem);
        }
        hasil_tukar?;
        Ok(())
    })();
    let _ = std::fs::remove_dir_all(&staging);
    if hasil.is_ok() {
        let _ = std::fs::remove_file(zip);
    }
    hasil?;
    println!("Pembaruan selesai dipasang di {}", root.display());
    Ok(())
}

/// Jalankan apply lalu selalu panggil restart, termasuk ketika apply gagal sebagian.
pub(super) fn apply_lalu_restart<F>(zip: &Path, root: &Path, restart: F) -> Result<()>
where
    F: FnOnce(&Path) -> Result<()>,
{
    apply_lalu_restart_dengan(zip, root, &mut lhm::SistemNyata, restart)
}

pub(super) fn apply_lalu_restart_dengan<S: lhm::Sistem, F>(
    zip: &Path,
    root: &Path,
    sistem: &mut S,
    restart: F,
) -> Result<()>
where
    F: FnOnce(&Path) -> Result<()>,
{
    let hasil = apply_dengan(zip, root, sistem);
    let pulih = restart(root);
    match (hasil, pulih) {
        (Ok(()), Ok(())) => Ok(()),
        (Err(e), Ok(())) => Err(e.context("pembaruan gagal diterapkan; server dijalankan ulang")),
        (Ok(()), Err(e)) => {
            Err(e.context("pembaruan terpasang tetapi server gagal dijalankan ulang"))
        }
        (Err(e), Err(r)) => Err(e.context(format!("server gagal dijalankan ulang: {r:#}"))),
    }
}

/// Alur mode `--apply-update`: terapkan paket lalu hidupkan kembali server.
pub fn apply_dan_restart(zip: &Path, root: &Path) -> Result<()> {
    apply_lalu_restart(zip, root, jalankan_ulang)
}

/// Jalankan ulang `tmbilling-server` setelah server lama melepas kunci instance.
pub fn jalankan_ulang(root: &Path) -> Result<()> {
    let nama = if cfg!(windows) {
        "tmbilling-server.exe"
    } else {
        "tmbilling-server"
    };
    let exe = root.join(nama);
    if !exe.is_file() {
        anyhow::bail!("biner server tidak ditemukan: {}", exe.display());
    }
    tunggu_server_lama_berhenti(root)?;
    std::process::Command::new(&exe)
        .current_dir(root)
        .spawn()
        .with_context(|| format!("gagal menjalankan ulang {}", exe.display()))?;
    println!("Server dijalankan ulang dari {}", exe.display());
    Ok(())
}

fn tunggu_server_lama_berhenti(root: &Path) -> Result<()> {
    let mulai = Instant::now();
    loop {
        match crate::utils::instance::acquire(root) {
            Ok(kunci) => {
                drop(kunci);
                return Ok(());
            }
            Err(e) => {
                if mulai.elapsed() >= BATAS_TUNGGU_KUNCI {
                    return Err(e).context("server lama masih berjalan; restart dibatalkan");
                }
                std::thread::sleep(JEDA_TUNGGU_KUNCI);
            }
        }
    }
}
