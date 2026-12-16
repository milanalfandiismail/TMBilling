use std::fmt;
use std::time::Duration;

/// Batas waktu yang sama dengan klien Tauri (fail fast: kiosk harus tahu server mati).
pub(super) const TIMEOUT: Duration = Duration::from_secs(4);
pub(super) const CLIENT_PATH: &str = "/api/v1/public/client";

#[derive(Debug)]
pub enum ApiError {
    Network(String),
    Http { status: u16, message: String },
    Parse,
}

impl fmt::Display for ApiError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ApiError::Network(e) => write!(f, "Koneksi Gagal: {e}"),
            ApiError::Http { status, message } if !message.is_empty() => write!(f, "{message}"),
            ApiError::Http { status, .. } => write!(f, "Gagal: {status}"),
            ApiError::Parse => write!(f, "Gagal urai data dari server."),
        }
    }
}

impl std::error::Error for ApiError {}

#[derive(Clone)]
pub struct ApiClient {
    pub(super) http: reqwest::Client,
    pub(super) base_url: String,
    pub(super) api_key: String,
}

/// Path relatif menang atas URL absolut: host mengikuti server yang dipakai klien ini.
pub fn qris_source(
    base_url: &str,
    qris_path: Option<&str>,
    qris_url: Option<&str>,
) -> Option<String> {
    let rel = qris_path.or(qris_url)?;
    if rel.starts_with('/') {
        Some(format!("{}{}", base_url, rel))
    } else {
        Some(rel.to_string())
    }
}

pub fn to_sha256_hash(val: &str) -> String {
    use sha2::{Digest, Sha256};
    let val = val.trim();
    if val.len() == 64 && val.chars().all(|c| c.is_ascii_hexdigit()) {
        return val.to_lowercase();
    }
    let mut hasher = Sha256::new();
    hasher.update(val.as_bytes());
    format!("{:x}", hasher.finalize())
}

pub fn is_emergency_response(status: &str, nama: Option<&str>) -> bool {
    status == "system" && nama == Some("SYSTEM")
}
