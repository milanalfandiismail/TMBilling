//! Endpoint laporan pelanggaran CSP: disimpan ke `logs/csp-report.jsonl`, satu JSON per baris.

use axum::body::Bytes;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde_json::{json, Value};
use std::io::Write;
use std::path::Path;
use std::sync::Arc;

use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;

const MAKS_BYTE: usize = 64 * 1024;
const MAKS_ITEM: usize = 200;
const MAKS_FILE: u64 = 5 * 1024 * 1024;
const NAMA_FILE: &str = "csp-report.jsonl";

/// Normalisasi dua format laporan: `application/csp-report` (objek) dan `application/reports+json` (array).
fn ambil_laporan(v: &Value) -> Vec<Value> {
    if let Some(isi) = v.get("csp-report") {
        return vec![isi.clone()];
    }
    if let Some(daftar) = v.as_array() {
        return daftar
            .iter()
            .filter(|item| item.get("type").and_then(Value::as_str) == Some("csp-violation"))
            .filter_map(|item| item.get("body").cloned())
            .collect();
    }
    vec![v.clone()]
}

fn tulis(dir: &Path, baris: &str) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)?;
    let path = dir.join(NAMA_FILE);
    let ukuran = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
    if ukuran > MAKS_FILE {
        let lama = dir.join(format!("{NAMA_FILE}.1"));
        let _ = std::fs::remove_file(&lama);
        let _ = std::fs::rename(&path, &lama);
    }
    let mut f = std::fs::OpenOptions::new().create(true).append(true).open(&path)?;
    f.write_all(baris.as_bytes())
}

pub async fn report(State(st): State<Arc<AppState>>, body: Bytes) -> StatusCode {
    if body.len() > MAKS_BYTE {
        return StatusCode::PAYLOAD_TOO_LARGE;
    }
    let teks = String::from_utf8_lossy(&body).to_string();
    let parsed: Option<Value> = serde_json::from_str(&teks).ok();
    let mut entri = match &parsed {
        Some(v) => ambil_laporan(v),
        None => Vec::new(),
    };
    if entri.is_empty() {
        entri.push(json!({ "mentah": teks }));
    }
    let waktu = chrono::Utc::now().to_rfc3339();
    let mut baris = String::new();
    for isi in entri {
        tracing::warn!(target: "csp", "pelanggaran CSP: {isi}");
        baris.push_str(&json!({ "waktu": waktu, "laporan": isi }).to_string());
        baris.push('\n');
    }
    if let Err(e) = tulis(&st.cfg.logs_dir, &baris) {
        tracing::warn!(target: "csp", "gagal menulis laporan CSP: {e}");
    }
    StatusCode::NO_CONTENT
}

pub async fn ringkasan(State(st): State<Arc<AppState>>, sesi: Kasir) -> Response {
    if let Err(res) = admin_only(&sesi) {
        return res;
    }
    let path = st.cfg.logs_dir.join(NAMA_FILE);
    let teks = std::fs::read_to_string(&path).unwrap_or_default();
    let jumlah = teks.lines().filter(|l| !l.trim().is_empty()).count();
    let mut items: Vec<Value> = Vec::new();
    for baris in teks.lines().rev().take(MAKS_ITEM) {
        if let Ok(v) = serde_json::from_str::<Value>(baris) {
            items.push(v);
        }
    }
    (
        StatusCode::OK,
        Json(json!({
            "success": true,
            "data": { "count": jumlah, "items": items, "file": path.display().to_string() }
        })),
    )
        .into_response()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn format_lama_dan_array_sama_sama_terbaca() {
        let lama = json!({"csp-report": {"violated-directive": "script-src-elem"}});
        assert_eq!(ambil_laporan(&lama).len(), 1);
        let baru = json!([
            {"type": "csp-violation", "body": {"effectiveDirective": "script-src-elem"}},
            {"type": "deprecation", "body": {}}
        ]);
        let hasil = ambil_laporan(&baru);
        assert_eq!(hasil.len(), 1);
        assert_eq!(hasil[0]["effectiveDirective"], "script-src-elem");
    }

    #[test]
    fn tulis_menambah_baris_dan_bukan_menimpa() {
        let mut dir = std::env::temp_dir();
        dir.push(format!("tm_csp_{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        tulis(&dir, "{\"a\":1}\n").unwrap();
        tulis(&dir, "{\"a\":2}\n").unwrap();
        let isi = std::fs::read_to_string(dir.join(NAMA_FILE)).unwrap();
        assert_eq!(isi.lines().count(), 2);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
