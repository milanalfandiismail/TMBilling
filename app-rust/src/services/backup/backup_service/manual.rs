use crate::state::AppState;
use crate::utils::logger;
use anyhow::Result;
use serde_json::{json, Value};
use std::fs;

use super::archive::{dir, snapshot, zip_db};
use super::types::MANUAL_PREFIX;

pub fn status(st: &AppState) -> Value {
    let mut v = {
        let guard = st.backup_status.lock().unwrap_or_else(|e| e.into_inner());
        guard.json()
    };
    let auto = {
        let guard = st.backup_auto.lock().unwrap_or_else(|e| e.into_inner());
        guard.json(chrono::Utc::now())
    };
    if let Some(obj) = v.as_object_mut() {
        obj.insert("auto".into(), auto);
    }
    v
}

/// Jalankan backup manual di background; 409 bila masih berjalan.
pub fn start_manual(st: std::sync::Arc<AppState>) -> Result<Value, (u16, String)> {
    {
        let mut guard = st.backup_status.lock().unwrap_or_else(|e| e.into_inner());
        if guard.running {
            return Err((409, "Backup manual sedang berjalan.".into()));
        }
        guard.running = true;
        guard.status = "running".into();
        guard.filename = None;
        guard.message = "Backup sedang berjalan".into();
    }
    let st_task = st.clone();
    tokio::spawn(async move {
        let hasil = create(&st_task, true).await;
        let mut guard = st_task
            .backup_status
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        guard.running = false;
        match hasil {
            Ok(h) => {
                if h.gagal.is_empty() {
                    guard.status = "succeeded".into();
                    guard.message = format!("Backup berhasil: {}", h.nama);
                } else {
                    guard.status = "partial".into();
                    guard.message = format!(
                        "Backup lokal selesai: {}; cloud gagal: {}",
                        h.nama,
                        h.gagal.join("; ")
                    );
                }
                guard.filename = Some(h.nama);
            }
            Err(e) => {
                guard.status = "failed".into();
                guard.message = format!("Backup gagal: {e}");
            }
        }
    });
    Ok(json!({"status": "running", "filename": null, "message": "Backup sedang berjalan"}))
}

pub fn list(st: &AppState) -> Vec<Value> {
    let mut out = Vec::new();
    if let Ok(rd) = fs::read_dir(dir(st)) {
        for e in rd.flatten() {
            let _path = e.path();
            let name = e.file_name().to_string_lossy().to_string();
            if !name.ends_with(".zip") {
                continue;
            }
            let meta = e.metadata().ok();
            let modified = meta.as_ref().and_then(|m| m.modified().ok()).map(|t| {
                chrono::DateTime::<chrono::Local>::from(t)
                    .format("%Y-%m-%d %H:%M:%S")
                    .to_string()
            });
            let ukuran = meta.as_ref().map(|m| m.len()).unwrap_or(0);
            out.push(json!({
                "filename": name,
                "size": ukuran,
                "size_mb": format!("{:.2}", ukuran as f64 / 1_048_576.0),
                "created_at": modified,
                "is_manual": name.starts_with(MANUAL_PREFIX),
            }));
        }
    }
    out.sort_by(|a, b| b["filename"].as_str().cmp(&a["filename"].as_str()));
    out
}

/// Jalankan backup otomatis bila jeda backoff setelah kegagalan sudah lewat.
pub async fn auto_run(st: &AppState) -> Result<Option<String>> {
    let now = chrono::Utc::now();
    {
        let mut guard = st.backup_auto.lock().unwrap_or_else(|e| e.into_inner());
        if !guard.can_attempt(now) {
            return Ok(None);
        }
        guard.start_attempt(now);
    }
    let hasil = create(st, false).await;
    let error = hasil.as_ref().err().map(|e| e.to_string());
    let cloud_error = hasil
        .as_ref()
        .ok()
        .and_then(|h| (!h.gagal.is_empty()).then(|| h.gagal.join("; ")));
    {
        let mut guard = st.backup_auto.lock().unwrap_or_else(|e| e.into_inner());
        guard.finish(error);
        guard.cloud_error = cloud_error;
    }
    hasil.map(|h| Some(h.nama))
}

pub struct HasilBackup {
    pub nama: String,
    pub unggah: Vec<String>,
    pub gagal: Vec<String>,
}

/// Buat backup manual (`manual_backup_<ts>.zip`) lalu unggah ke cloud.
pub async fn create(st: &AppState, manual: bool) -> Result<HasilBackup> {
    let name = {
        let _write_guard = st.write().await;
        create_locked(st, manual).await?
    };
    let (unggah, gagal) = upload_named(st, &name).await;
    Ok(HasilBackup {
        nama: name,
        unggah,
        gagal,
    })
}

/// Sama seperti `create`, tetapi pemanggil sudah memegang gerbang tulis.
/// Jangan panggil `st.write()` lagi di dalam sini (mutex non-reentrant).
pub async fn create_locked(st: &AppState, manual: bool) -> Result<String> {
    let prefix = if manual { MANUAL_PREFIX } else { "backup_" };
    let name = format!(
        "{prefix}{}.zip",
        chrono::Local::now().format("%Y%m%d_%H%M%S")
    );
    let dest = dir(st).join(&name);
    let tmp = st
        .cfg
        .root
        .join("instance")
        .join(format!("backup_tmp_{}.db", std::process::id()));
    snapshot(&st.pool, &tmp).await?;
    let zip_res = zip_db(&tmp, &dest);
    let _ = fs::remove_file(&tmp);
    zip_res?;
    logger::rec("SYSTEM", "DATABASE_BACKUP", &format!("File: {name}"));
    Ok(name)
}

/// Unggah berkas backup yang sudah jadi ke semua provider cloud (tanpa memegang lock).
pub async fn upload_named(st: &AppState, name: &str) -> (Vec<String>, Vec<String>) {
    let dest = dir(st).join(name);
    let (unggah, gagal) = super::super::cloud::upload(st, &dest).await;
    if unggah.is_empty() && gagal.is_empty() {
        logger::rec(
            "SYSTEM",
            "BACKUP_CLOUD_SKIPPED",
            "Tidak ada provider cloud aktif",
        );
    }
    for nama in &unggah {
        logger::rec(
            "SYSTEM",
            "BACKUP_CLOUD_SUCCESS",
            &format!("Berhasil mengunggah ke {nama}"),
        );
    }
    for nama in &gagal {
        logger::rec(
            "SYSTEM",
            "BACKUP_CLOUD_FAILED",
            &format!("Gagal mengunggah ke {nama}"),
        );
    }
    st.backup_auto
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .providers_failed = gagal.clone();
    (unggah, gagal)
}
