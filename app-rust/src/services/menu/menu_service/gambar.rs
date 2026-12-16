//! Penyimpanan dan validasi gambar menu.

use crate::state::AppState;
use crate::utils::http::Upload;
use serde_json::Value;

const GAMBAR_PREFIX: &str = "/static/uploads/menu/";
const EXT_GAMBAR: [&str; 5] = ["png", "jpg", "jpeg", "gif", "webp"];
const MAX_PIKSEL: u64 = 40_000_000;

fn kosong_ke_none(raw: Option<&Value>) -> Option<String> {
    match raw {
        Some(Value::String(s)) => {
            let s = s.trim().to_string();
            if s.is_empty() {
                None
            } else {
                Some(s)
            }
        }
        Some(Value::Null) | None => None,
        Some(other) => Some(other.to_string()),
    }
}

pub(super) fn validasi_gambar_path(raw: Option<&Value>) -> Result<Option<String>, String> {
    let Some(nilai) = kosong_ke_none(raw) else {
        return Ok(None);
    };
    if !nilai.starts_with(GAMBAR_PREFIX) {
        return Err("Path gambar menu tidak valid".into());
    }
    Ok(Some(nilai))
}

fn nama_berkas_aman(raw: &str) -> String {
    let base = raw.replace('\\', "/");
    let base = base.rsplit('/').next().unwrap_or("");
    base.chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_') {
                c
            } else {
                '_'
            }
        })
        .collect()
}

/// Validasi isi gambar (pengganti `PIL.Image.verify`) lalu simpan ke `static/uploads/menu`.
pub(super) async fn simpan_gambar(st: &AppState, upload: &Upload) -> Result<String, String> {
    let nama = nama_berkas_aman(&upload.filename);
    let ext = nama.rsplit('.').next().unwrap_or("").to_lowercase();
    if !nama.contains('.') || !EXT_GAMBAR.contains(&ext.as_str()) {
        return Err(format!(
            "Format berkas '{}' tidak diizinkan. Gunakan: png, jpg, jpeg, gif, webp",
            upload.filename
        ));
    }
    // Dekode tetap penuh (Pillow hanya verify), tetapi di luar runtime async.
    let cek = upload.bytes.clone();
    tokio::task::spawn_blocking(move || {
        let gambar = image::load_from_memory(&cek).map_err(|_| "File gambar tidak valid")?;
        if u64::from(gambar.width()) * u64::from(gambar.height()) > MAX_PIKSEL {
            return Err("Gambar terlalu besar (maksimum 40 megapiksel)".to_string());
        }
        Ok::<(), String>(())
    })
    .await
    .map_err(|e| e.to_string())??;
    let folder = st.cfg.root.join("app/static/uploads/menu");
    tokio::fs::create_dir_all(&folder)
        .await
        .map_err(|e| e.to_string())?;
    let unik = format!(
        "{}_{:08x}.{}",
        nama.rsplit_once('.').map(|(b, _)| b).unwrap_or(&nama),
        rand::random::<u32>(),
        ext
    );
    tokio::fs::write(folder.join(&unik), &upload.bytes)
        .await
        .map_err(|e| e.to_string())?;
    Ok(format!("{GAMBAR_PREFIX}{unik}"))
}

pub(super) async fn hapus_gambar(st: &AppState, path: &str) {
    let nama = nama_berkas_aman(path);
    let _ = tokio::fs::remove_file(st.cfg.root.join("app/static/uploads/menu").join(nama)).await;
}
