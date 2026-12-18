//! Konfigurasi runtime: memuat `.env`, mengelola `SECRET_KEY`, dan path direktori server.

use anyhow::Result;
use std::path::PathBuf;

mod env;

pub use env::write_env_value;

#[derive(Debug, Clone)]
pub struct Config {
    pub root: PathBuf,
    pub version: String,
    pub secret_key: String,
    pub db_path: PathBuf,
    pub upload_dir: PathBuf,
    pub logs_dir: PathBuf,
    pub backup_dir: PathBuf,
    pub notes_dir: PathBuf,
    pub timezone: String,
    pub client_api_key: String,
    pub cookie_secure: bool,
}

impl Config {
    pub fn load(root: impl Into<PathBuf>) -> Result<Self> {
        let root = root.into();
        let env = env::read_env(&root.join(".env"));
        let secret_key = env::get_or_create_secret_key(&root, &env)?;
        let timezone = env::env_get(&env, "TIMEZONE")
            .or_else(|| env::env_get(&env, "APP_TIMEZONE"))
            .unwrap_or_else(|| "Asia/Makassar".to_string());

        let cookie_secure = matches!(
            env::env_get(&env, "COOKIE_SECURE")
                .unwrap_or_default()
                .to_ascii_lowercase()
                .as_str(),
            "1" | "true" | "yes" | "on"
        );
        crate::middleware::csrf::set_secure(cookie_secure);
        Ok(Self {
            db_path: root.join("instance").join("warnet.db"),
            upload_dir: root.join("app").join("static").join("uploads"),
            logs_dir: root.join("logs"),
            backup_dir: root.join("backups"),
            notes_dir: root.join("instance").join("notes"),
            version: env!("CARGO_PKG_VERSION").to_string(),
            secret_key,
            timezone,
            client_api_key: env::env_get(&env, "CLIENT_API_KEY").unwrap_or_default(),
            cookie_secure,
            root,
        })
    }

    /// Angka versi untuk cache-busting aset, setara `Config.get_cache_version()`.
    pub fn cache_version(&self) -> String {
        let digits: String = self
            .version
            .chars()
            .filter(|c| c.is_ascii_digit())
            .collect();
        if digits.is_empty() {
            "1".into()
        } else {
            digits
        }
    }

    pub fn version_tag(&self) -> String {
        if self.version.starts_with('v') {
            self.version.clone()
        } else {
            format!("v{}", self.version)
        }
    }
}

pub mod paths {
    use super::Config;
    use anyhow::{Context, Result};
    use std::fs;

    /// Membuat seluruh direktori yang dipakai server; aman dipanggil berulang.
    pub fn ensure(cfg: &Config) -> Result<()> {
        let dirs = [
            cfg.logs_dir.join("archives"),
            cfg.backup_dir.clone(),
            cfg.notes_dir.clone(),
            cfg.root
                .join("instance")
                .join("uploads")
                .join("screenshots"),
            cfg.root
                .join("app")
                .join("static")
                .join("uploads")
                .join("games"),
            cfg.root
                .join("app")
                .join("static")
                .join("uploads")
                .join("menu"),
            cfg.root
                .join("app")
                .join("static")
                .join("uploads")
                .join("qris"),
            cfg.root
                .join("app")
                .join("static")
                .join("uploads")
                .join("screenshots"),
            cfg.root.join("client-update"),
        ];
        for d in dirs {
            fs::create_dir_all(&d).with_context(|| format!("gagal membuat {}", d.display()))?;
        }
        fs::create_dir_all(cfg.root.join("instance"))?;
        Ok(())
    }
}
