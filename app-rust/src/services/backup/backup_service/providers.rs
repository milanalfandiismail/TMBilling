use crate::state::AppState;

use super::archive::dir;
use super::types::MANUAL_PREFIX;

/// Nama provider mengikuti Python: Discord Webhook / WebDAV / Google Drive / NAS.
/// Usia arsip backup non-manual terbaru (jam); `None` bila belum ada.
pub fn latest_age_hours(st: &AppState) -> Option<f64> {
    let dir = dir(st);
    let mut terbaru: Option<std::time::SystemTime> = None;
    for entry in std::fs::read_dir(&dir).ok()?.flatten() {
        let nama = entry.file_name().to_string_lossy().to_string();
        if !nama.ends_with(".zip") || nama.starts_with(MANUAL_PREFIX) {
            continue;
        }
        if let Ok(meta) = entry.metadata() {
            if let Ok(waktu) = meta.modified() {
                terbaru = Some(terbaru.map_or(waktu, |t| t.max(waktu)));
            }
        }
    }
    terbaru.map(|t| {
        std::time::SystemTime::now()
            .duration_since(t)
            .map(|d| d.as_secs_f64() / 3600.0)
            .unwrap_or(0.0)
    })
}

pub fn provider_name(kind: &str) -> Option<&'static str> {
    match kind {
        "webhook" => Some("Discord Webhook"),
        "webdav" => Some("WebDAV"),
        "gdrive" => Some("Google Drive"),
        "nas" => Some("NAS"),
        _ => None,
    }
}

pub fn reachable(target: &str) -> bool {
    let t = target.trim();
    let is_http = t.starts_with("http://");
    let clean = t
        .trim_start_matches("https://")
        .trim_start_matches("http://");
    let host_port = clean.split('/').next().unwrap_or(clean);
    let addr = if host_port.contains(':') {
        host_port.to_string()
    } else if is_http {
        format!("{host_port}:80")
    } else {
        format!("{host_port}:443")
    };
    use std::net::ToSocketAddrs;
    match addr.to_socket_addrs() {
        Ok(mut it) => match it.next() {
            Some(sa) => {
                std::net::TcpStream::connect_timeout(&sa, std::time::Duration::from_secs(5)).is_ok()
            }
            None => false,
        },
        Err(_) => false,
    }
}
