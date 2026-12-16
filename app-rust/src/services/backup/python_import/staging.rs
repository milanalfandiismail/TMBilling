use crate::state::AppState;
use anyhow::{anyhow, Context, Result};
use sha2::{Digest, Sha256};
use std::fs;
use std::io::{Cursor, Read};
use std::path::{Path, PathBuf};

pub struct Staged {
    pub path: PathBuf,
    pub token: String,
}

fn staging_root(st: &AppState) -> PathBuf {
    st.cfg.root.join("instance").join("import_staging")
}

pub fn token_path(st: &AppState, token: &str) -> Option<PathBuf> {
    if token.len() != 64 || !token.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    let path = staging_root(st).join(token).join("upload.db");
    path.exists().then_some(path)
}

const STAGING_TTL_DETIK: u64 = 24 * 60 * 60;

/// Hapus staging pratinjau yang tidak pernah diterapkan (>24 jam).
fn bersihkan_staging(root: &Path) {
    let Ok(entries) = fs::read_dir(root) else {
        return;
    };
    for entry in entries.flatten() {
        let basi = entry
            .metadata()
            .and_then(|m| m.modified())
            .ok()
            .and_then(|t| t.elapsed().ok())
            .is_some_and(|d| d.as_secs() > STAGING_TTL_DETIK);
        if basi {
            let _ = fs::remove_dir_all(entry.path());
        }
    }
}

/// Simpan unggahan `.db` atau ZIP (mengambil `warnet.db` + `warnet.db-wal`).
pub fn stage(st: &AppState, bytes: &[u8]) -> Result<Staged> {
    if bytes.len() > 256 * 1024 * 1024 {
        return Err(anyhow!("Berkas terlalu besar (maks 256 MB)"));
    }
    let token = hex::encode(Sha256::digest(bytes));
    bersihkan_staging(&staging_root(st));
    let dir = staging_root(st).join(&token);
    fs::create_dir_all(&dir)?;
    let path = dir.join("upload.db");
    if bytes.starts_with(b"PK\x03\x04") {
        let mut zip = zip::ZipArchive::new(Cursor::new(bytes)).context("Arsip ZIP rusak")?;
        let (mut db, mut ada_wal) = (false, false);
        for i in 0..zip.len() {
            let mut entry = zip.by_index(i)?;
            // Nama tujuan ditentukan di sini, bukan dari entri, sehingga path traversal tidak mungkin.
            let tujuan = if entry.name().ends_with(".db-wal") {
                ada_wal = true;
                dir.join("upload.db-wal")
            } else if entry.name().ends_with(".db") {
                db = true;
                dir.join("upload.db")
            } else {
                continue;
            };
            let mut buf = Vec::new();
            entry.read_to_end(&mut buf)?;
            fs::write(tujuan, buf)?;
        }
        let _ = ada_wal;
        if !db {
            return Err(anyhow!("Arsip tidak berisi berkas .db"));
        }
    } else {
        fs::write(&path, bytes)?;
    }
    Ok(Staged { path, token })
}
