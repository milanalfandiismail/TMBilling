use serde_json::{json, Value};
use std::io::Read;
use std::path::Path;
use std::time::Duration;

pub(super) const BATAS_DISCORD: u64 = 24 * 1024 * 1024;

pub(super) fn basic(user: &str, pass: &str) -> String {
    use base64::Engine;
    format!(
        "Basic {}",
        base64::engine::general_purpose::STANDARD.encode(format!("{user}:{pass}"))
    )
}

pub(super) fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout(Duration::from_secs(30))
        .build()
}

pub(super) fn agent_unggah() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(30))
        .timeout(Duration::from_secs(600))
        .build()
}

pub(super) fn multipart_head(
    boundary: &str,
    fields: &[(&str, &str)],
    nama_berkas: Option<&str>,
) -> Vec<u8> {
    let mut head: Vec<u8> = Vec::new();
    for (k, v) in fields {
        head.extend_from_slice(
            format!("--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n")
                .as_bytes(),
        );
    }
    if let Some(nama) = nama_berkas {
        head.extend_from_slice(
            format!(
                "--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{nama}\"\r\nContent-Type: application/zip\r\n\r\n"
            )
            .as_bytes(),
        );
    }
    head
}

pub(super) fn multipart_footer(boundary: &str) -> Vec<u8> {
    format!("\r\n--{boundary}--\r\n").into_bytes()
}

/// Rangkai head + isi berkas + tail menjadi satu aliran tanpa menyalin arsip ke memori.
pub(super) fn send_streamed(
    req: ureq::Request,
    head: &[u8],
    path: &Path,
    tail: &[u8],
) -> Result<(), String> {
    let file = std::fs::File::open(path).map_err(|e| e.to_string())?;
    let ukuran = file.metadata().map_err(|e| e.to_string())?.len();
    let total = head.len() as u64 + ukuran + tail.len() as u64;
    let body = std::io::Cursor::new(head.to_vec())
        .chain(file)
        .chain(std::io::Cursor::new(tail.to_vec()));
    req.set("Content-Length", &total.to_string())
        .send(body)
        .map(|_| ())
        .map_err(|e| e.to_string())
}

pub(super) fn webhook_post(agent: &ureq::Agent, url: &str, isi: &str) -> bool {
    agent
        .post(url)
        .set("User-Agent", "TMBilling-Backup-Agent/1.0")
        .send_json(json!({ "content": isi }))
        .is_ok()
}

pub(super) fn gdrive_token(
    agent: &ureq::Agent,
    id: &str,
    secret: &str,
    refresh: &str,
) -> Option<String> {
    let res = agent
        .post("https://oauth2.googleapis.com/token")
        .send_form(&[
            ("client_id", id),
            ("client_secret", secret),
            ("refresh_token", refresh),
            ("grant_type", "refresh_token"),
        ])
        .ok()?;
    let v: Value = res.into_json().ok()?;
    v.get("access_token")?.as_str().map(|s| s.to_string())
}
