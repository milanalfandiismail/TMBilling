use crate::services::settings::settings_service as settings;
use crate::state::AppState;
use std::path::PathBuf;

pub(super) enum Target {
    Webhook(String),
    Webdav {
        url: String,
        user: String,
        pass: String,
    },
    Gdrive {
        id: String,
        secret: String,
        refresh: String,
        folder: String,
    },
    Nas(PathBuf),
}

impl Target {
    pub(super) fn name(&self) -> &'static str {
        match self {
            Target::Webhook(_) => "Discord Webhook",
            Target::Webdav { .. } => "WebDAV",
            Target::Gdrive { .. } => "Google Drive",
            Target::Nas(_) => "NAS",
        }
    }
}

/// Provider aktif, urut seperti Python. Kosong bila tak ada yang diaktifkan.
pub(super) async fn targets(st: &AppState) -> Vec<Target> {
    let s = settings::get_all(st).await;
    let on = |k: &str| {
        s.get(k)
            .map(|v| matches!(v.trim().to_ascii_lowercase().as_str(), "true" | "1"))
            .unwrap_or(false)
    };
    let v = |k: &str| s.get(k).cloned().unwrap_or_default();
    let mut out = Vec::new();
    let webhook = v("backup_discord_webhook_url");
    if on("backup_discord_enabled") && !webhook.is_empty() {
        out.push(Target::Webhook(webhook));
    }
    let dav = v("backup_webdav_url");
    if on("backup_webdav_enabled") && !dav.is_empty() {
        out.push(Target::Webdav {
            url: dav,
            user: v("backup_webdav_username"),
            pass: v("backup_webdav_password"),
        });
    }
    let (cid, csec, rtok) = (
        v("backup_gdrive_client_id"),
        v("backup_gdrive_client_secret"),
        v("backup_gdrive_refresh_token"),
    );
    if on("backup_gdrive_enabled") && !cid.is_empty() && !csec.is_empty() && !rtok.is_empty() {
        out.push(Target::Gdrive {
            id: cid,
            secret: csec,
            refresh: rtok,
            folder: v("backup_gdrive_folder_id"),
        });
    }
    let nas = v("backup_nas_path");
    if on("backup_nas_enabled") && !nas.is_empty() {
        out.push(Target::Nas(PathBuf::from(nas)));
    }
    out
}
