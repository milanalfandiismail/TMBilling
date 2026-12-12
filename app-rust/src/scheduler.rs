//! Job berkala 60 detik: flush uptime, deteksi blackout, cleanup sesi, reaper VNC,
//! backup harian, dan prune log uptime.

use std::sync::Arc;
use std::time::Duration;

use crate::services;
use crate::state::AppState;

pub const TICK_SECONDS: u64 = 60;

pub fn spawn(st: Arc<AppState>) {
    tokio::spawn(async move {
        let mut tick = tokio::time::interval(Duration::from_secs(TICK_SECONDS));
        loop {
            tick.tick().await;
            if let Err(e) = once(&st).await {
                tracing::warn!("job berkala gagal: {e}");
            }
        }
    });
}

async fn once(st: &Arc<AppState>) -> anyhow::Result<()> {
    if let Err(e) = flush_uptime(st).await {
        tracing::warn!("flush uptime gagal: {e}");
    }
    if let Err(e) = services::blackout::blackout_service::deteksi(st, None).await {
        tracing::warn!("deteksi blackout gagal: {e}");
    }
    let _ = services::sesi::sesi_service::cleanup_expired(st).await;
    let _ = services::sesi::sesi_service::cleanup_inactive_admin_sessions(st).await;
    services::vnc::vnc_service::reap(st);
    if let Err(e) = harian(st).await {
        tracing::warn!("job harian gagal: {e}");
    }
    Ok(())
}

pub async fn flush_uptime(st: &Arc<AppState>) -> anyhow::Result<()> {
    let tz = services::settings::settings_service::active_timezone(st).await;
    let tanggal = crate::utils::time::today_local(&tz)
        .format("%Y-%m-%d")
        .to_string();
    let delta: Vec<(i64, i64, i64)> = st
        .uptime
        .snapshot()
        .into_iter()
        .map(|(id, acc)| (id, acc.online, acc.billing))
        .collect();
    if delta.is_empty() {
        return Ok(());
    }
    let _guard = st.write().await;
    crate::repositories::uptime::flush(&st.pool, &tanggal, &delta).await?;
    // Baru kurangi akumulator setelah DB benar-benar menerima delta.
    st.uptime.deduct(&delta);
    Ok(())
}

/// Backup otomatis bila arsip terakhir lebih tua dari 24 jam; prune uptime sekali sehari.
async fn harian(st: &Arc<AppState>) -> anyhow::Result<()> {
    let basi = services::backup::backup_service::latest_age_hours(st);
    if basi.map(|jam| jam >= 24.0).unwrap_or(true) {
        match services::backup::backup_service::auto_run(st).await {
            Ok(Some(nama)) => tracing::info!("backup otomatis dibuat: {nama}"),
            Ok(None) => {}
            Err(e) => tracing::warn!("backup otomatis gagal: {e}"),
        }
    }
    let tz = services::settings::settings_service::active_timezone(st).await;
    let batas = (crate::utils::time::today_local(&tz) - chrono::Duration::days(366))
        .format("%Y-%m-%d")
        .to_string();
    let _guard = st.write().await;
    crate::repositories::uptime::prune(&st.pool, &batas).await?;
    drop(_guard);
    let logs = st.cfg.logs_dir.clone();
    let backup = st.cfg.backup_dir.clone();
    let _ = tokio::task::spawn_blocking(move || {
        prune_old_files(&logs, 30, None);
        prune_old_files(&backup, 30, Some("manual_backup_"));
    })
    .await;
    Ok(())
}

/// Hapus file log atau backup otomatis yang lebih tua dari `max_age_days`.
fn prune_old_files(dir: &std::path::Path, max_age_days: u64, skip_prefix: Option<&str>) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    let cutoff = std::time::SystemTime::now()
        .checked_sub(Duration::from_secs(max_age_days * 86_400))
        .unwrap_or(std::time::SystemTime::UNIX_EPOCH);
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        if let Some(prefix) = skip_prefix {
            if path.file_name().and_then(|n| n.to_str()).is_some_and(|n| n.starts_with(prefix)) {
                continue;
            }
        }
        if let Ok(meta) = entry.metadata() {
            if let Ok(modified) = meta.modified() {
                if modified < cutoff {
                    let _ = std::fs::remove_file(&path);
                }
            }
        }
    }
}
