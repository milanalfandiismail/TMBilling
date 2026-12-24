use super::common::{
    agent_unggah, basic, gdrive_token, multipart_footer, multipart_head, send_streamed, webhook_post,
    BATAS_DISCORD,
};
use super::target::{targets, Target};
use crate::state::AppState;
use crate::utils::logger;
use serde_json::json;
use std::path::Path;

impl Target {
    fn upload(&self, path: &Path) -> Result<(), String> {
        let nama = path
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string();
        let ukuran = std::fs::metadata(path).map_err(|e| e.to_string())?.len();
        let agent = agent_unggah();
        match self {
            Target::Webhook(url) => {
                if ukuran > BATAS_DISCORD {
                    let pesan = format!(
                        "⚠️ **TMBilling Backup Alert**\nDatabase backup file (`{nama}`) is too large for Discord attachment ({:.2}MB). Please download it manually from the cashier dashboard.",
                        ukuran as f64 / (1024.0 * 1024.0)
                    );
                    let _ = webhook_post(&agent, url, &pesan);
                    return Err(format!(
                        "berkas {:.2} MB melebihi batas 24 MB Discord",
                        ukuran as f64 / (1024.0 * 1024.0)
                    ));
                }
                let boundary = format!("----tm{}", hex::encode(rand::random::<[u8; 8]>()));
                let head = multipart_head(
                    &boundary,
                    &[(
                        "content",
                        &format!("📅 **TMBilling Auto-Backup**\nFile: `{nama}`"),
                    )],
                    Some(&nama),
                );
                let tail = multipart_footer(&boundary);
                let req = agent
                    .post(url)
                    .set("User-Agent", "TMBilling-Backup-Agent/1.0")
                    .set(
                        "Content-Type",
                        &format!("multipart/form-data; boundary={boundary}"),
                    );
                send_streamed(req, &head, path, &tail)
            }
            Target::Webdav { url, user, pass } => {
                let base = if url.ends_with('/') {
                    url.clone()
                } else {
                    format!("{url}/")
                };
                let mut req = agent
                    .put(&format!("{base}{nama}"))
                    .set("Content-Type", "application/zip");
                if !user.is_empty() && !pass.is_empty() {
                    let auth = basic(user, pass);
                    req = req.set("Authorization", &auth);
                }
                send_streamed(req, &[], path, &[])
            }
            Target::Gdrive {
                id,
                secret,
                refresh,
                folder,
            } => {
                let token = gdrive_token(&agent, id, secret, refresh)
                    .ok_or_else(|| "gagal memperoleh access token Google".to_string())?;
                let meta = if folder.is_empty() {
                    json!({ "name": nama })
                } else {
                    json!({ "name": nama, "parents": [folder] })
                };
                let boundary = format!("tm{}", hex::encode(rand::random::<[u8; 8]>()));
                let head = format!(
                    "--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta}\r\n--{boundary}\r\nContent-Type: application/zip\r\n\r\n"
                );
                let tail = format!("\r\n--{boundary}--\r\n");
                let req = agent
                    .post("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart")
                    .set("Authorization", &format!("Bearer {token}"))
                    .set(
                        "Content-Type",
                        &format!("multipart/related; boundary={boundary}"),
                    );
                send_streamed(req, head.as_bytes(), path, tail.as_bytes())
            }
            Target::Nas(dir) => std::fs::copy(path, dir.join(&nama))
                .map(|_| ())
                .map_err(|e| e.to_string()),
        }
    }
}

/// Unggah ke semua provider aktif; kembalikan (berhasil, gagal) berisi nama provider.
pub async fn upload(st: &AppState, path: &Path) -> (Vec<String>, Vec<String>) {
    let daftar = targets(st).await;
    if daftar.is_empty() {
        return (Vec::new(), Vec::new());
    }
    let path = path.to_path_buf();
    let tugas = tokio::task::spawn_blocking(move || {
        let (mut ok, mut gagal) = (Vec::new(), Vec::new());
        for t in &daftar {
            match t.upload(&path) {
                Ok(()) => ok.push(t.name().to_string()),
                Err(e) => gagal.push(format!("{}: {e}", t.name())),
            }
        }
        (ok, gagal)
    });
    match tugas.await {
        Ok(r) => r,
        Err(e) => {
            logger::rec(
                "SYSTEM",
                "BACKUP_CLOUD_ERROR",
                &format!("Tugas unggah cloud gagal: {e}"),
            );
            (Vec::new(), vec!["Cloud: tugas unggah gagal".to_string()])
        }
    }
}
