use crate::state::AppState;
use crate::utils::{http::Upload, validators};
use serde_json::Value;

const EXT_ICON: [&str; 5] = ["png", "jpg", "jpeg", "webp", "ico"];

pub(super) fn nama_berkas_aman(raw: &str) -> String {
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

pub(super) async fn simpan_icon(st: &AppState, upload: &Upload) -> Result<String, String> {
    let nama = nama_berkas_aman(&upload.filename);
    let ext = nama.rsplit('.').next().unwrap_or("").to_lowercase();
    if !nama.contains('.') || !EXT_ICON.contains(&ext.as_str()) {
        return Err(format!(
            "Format berkas '{}' tidak diizinkan. Gunakan: png, jpg, jpeg, webp, ico",
            upload.filename
        ));
    }
    let cek = upload.bytes.clone();
    tokio::task::spawn_blocking(move || {
        let gambar = image::load_from_memory(&cek).map_err(|_| "File gambar tidak valid")?;
        if gambar.width() == 0
            || gambar.height() == 0
            || u64::from(gambar.width()) * u64::from(gambar.height()) > 40_000_000
        {
            return Err("Gambar tidak valid atau terlalu besar".to_string());
        }
        Ok::<(), String>(())
    })
    .await
    .map_err(|e| e.to_string())??;
    let folder = st.cfg.root.join("app/static/uploads/games");
    tokio::fs::create_dir_all(&folder)
        .await
        .map_err(|e| e.to_string())?;
    let unik = format!("{}_{}", chrono::Utc::now().timestamp(), nama);
    tokio::fs::write(folder.join(&unik), &upload.bytes)
        .await
        .map_err(|e| e.to_string())?;
    Ok(unik)
}

pub(super) async fn hapus_icon(st: &AppState, nama: &str) {
    let base = nama_berkas_aman(nama);
    let _ = tokio::fs::remove_file(st.cfg.root.join("app/static/uploads/games").join(base)).await;
}

pub(super) fn normalize_kategori(raw: Option<&Value>) -> Result<Option<String>, String> {
    let Some(v) = raw else { return Ok(None) };
    let items: Vec<String> = match v {
        Value::Array(a) => a
            .iter()
            .map(|x| x.as_str().unwrap_or("").trim().to_string())
            .filter(|s| !s.is_empty())
            .collect(),
        Value::String(s) => s
            .split(',')
            .map(|x| x.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect(),
        other => return Ok(Some(other.to_string())),
    };
    if items.is_empty() {
        return Ok(None);
    }
    let mut bersih = Vec::new();
    for item in items {
        bersih.push(validators::text(&item, 1, 50, "Kategori Game", false)?);
    }
    Ok(Some(bersih.join(", ")))
}

pub(super) fn tipe_valid(raw: Option<&str>) -> Result<String, String> {
    let tipe = raw.unwrap_or("game").trim().to_lowercase();
    if matches!(tipe.as_str(), "game" | "aplikasi") {
        Ok(tipe)
    } else {
        Err("Tipe Game harus salah satu dari: game, aplikasi".into())
    }
}

pub(super) fn sekarang() -> String {
    chrono::Utc::now().format("%Y-%m-%d %H:%M:%S").to_string()
}

pub(super) fn teks_opsional(
    data: &Value,
    key: &str,
    field: &str,
) -> Result<Option<String>, String> {
    let raw = data
        .get(key)
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim()
        .to_string();
    if raw.is_empty() {
        return Ok(None);
    }
    Ok(Some(validators::text(&raw, 1, 255, field, false)?))
}

pub(super) fn nilai_bool(v: Option<&Value>) -> Option<bool> {
    let v = v?;
    match v {
        Value::Bool(b) => Some(*b),
        Value::String(s) => Some(matches!(
            s.trim().to_lowercase().as_str(),
            "true" | "1" | "yes"
        )),
        Value::Number(n) => Some(n.as_i64().unwrap_or(0) != 0),
        _ => None,
    }
}
