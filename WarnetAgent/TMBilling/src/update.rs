//! Update klien manual dari server: unduh, verifikasi, tukar exe, keluar.

mod apply;
mod paths;

#[cfg(test)]
mod tests;

use std::path::PathBuf;
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};

use crate::api::client::ApiClient;
use crate::platform::security;

pub use apply::apply;
pub use paths::{apply_args, swap_paths};

static SEDANG_JALAN: AtomicBool = AtomicBool::new(false);

pub fn sedang_berjalan() -> bool {
    SEDANG_JALAN.load(Ordering::SeqCst)
}

/// Reset penanda saat `install` gagal; jalur sukses memanggil `exit(0)` dan melewati Drop.
struct Penjaga;

impl Drop for Penjaga {
    fn drop(&mut self) {
        SEDANG_JALAN.store(false, Ordering::SeqCst);
    }
}

/// stdout klien GUI (`windows_subsystem = "windows"`) tidak terlihat siapa pun,
/// jadi kegagalan update dicatat ke `%LOCALAPPDATA%\TMBilling\update.log`.
pub(crate) fn catat(pesan: &str) {
    println!("{pesan}");
    let Some(dir) = std::env::var_os("LOCALAPPDATA") else {
        return;
    };
    let path = PathBuf::from(dir).join("TMBilling").join("update.log");
    if let Some(induk) = path.parent() {
        let _ = std::fs::create_dir_all(induk);
    }
    if let Ok(mut f) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
    {
        use std::io::Write;
        let _ = writeln!(f, "{pesan}");
    }
}

/// Unduh paket, siapkan swap, lalu keluar agar helper menukar exe dan watchdog menghidupkannya.
pub async fn install(client: &ApiClient) -> Result<(), String> {
    // Kasir bisa klik dua kali sebelum antrean sempat habis; dua install akan berebut berkas yang sama.
    if SEDANG_JALAN.swap(true, Ordering::SeqCst) {
        return Err("update lain sedang berjalan".into());
    }
    let _penjaga = Penjaga;
    catat("[update] install dimulai");
    let exe = std::env::current_exe().map_err(|e| format!("exe path: {e}"))?;
    let dir = exe.parent().ok_or("exe tanpa folder")?.to_path_buf();
    let [exe_now, old, new, helper] = swap_paths(&dir);

    let bytes = client
        .update_bytes()
        .await
        .ok_or("unduh paket update gagal")?;
    let remote = security::hash_bytes(&bytes);
    // 200 dengan body JSON/HTML (halaman error) juga lewat `is_success`; tanpa cek ini exe diganti sampah.
    if !bytes.starts_with(b"MZ") {
        catat(&format!("[update] paket bukan exe: {} byte", bytes.len()));
        return Err("paket update bukan exe".into());
    }
    let current = security::hash_file(&exe_now)?;
    catat(&format!("[update] remote={remote} lokal={current}"));
    if security::hashes_match(&current, &remote) {
        catat("[update] paket identik dengan exe berjalan, dilewati");
        return Ok(());
    }

    std::fs::write(&new, &bytes).map_err(|e| format!("tulis paket: {e}"))?;
    let tertulis = security::hash_file(&new)?;
    if !security::hashes_match(&remote, &tertulis) {
        let _ = std::fs::remove_file(&new);
        return Err("hash paket tidak cocok".into());
    }

    // Dua hash ditulis sebelum ada berkas yang berubah: exe lama tetap lolos lewat `_prev`
    // bila proses mati sebelum swap, exe baru lolos lewat `Hash_TMBilling` setelahnya.
    security::set_hashes(&remote, Some(&current))?;

    let batal = |pesan: String| {
        let _ = std::fs::remove_file(&new);
        // Tanpa `_prev`, exe yang masih di disk hanya cocok kalau keduanya memuat hash lamanya.
        let _ = security::set_hashes(&current, Some(&current));
        Err(pesan)
    };

    // Cadangan manual untuk admin; tidak dipakai jalur otomatis.
    if let Err(e) = std::fs::copy(&exe_now, &old) {
        return batal(format!("salin exe lama: {e}"));
    }
    // Exe yang sedang berjalan tidak bisa ditimpa (image termap, `rename` -> Access denied),
    // jadi salinan exe ini yang menukar berkas setelah proses utama keluar.
    if let Err(e) = std::fs::copy(&exe_now, &helper) {
        return batal(format!("salin helper: {e}"));
    }
    let spawned = Command::new(&helper)
        .arg("--apply-update")
        .arg(&new)
        .arg(&exe_now)
        .spawn();
    if let Err(e) = spawned {
        return batal(format!("jalankan helper: {e}"));
    }

    catat("[update] paket siap, keluar untuk restart oleh watchdog");
    std::process::exit(0);
}
