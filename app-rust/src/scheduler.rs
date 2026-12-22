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
    crate::middleware::auth::session::prune_revoked_before(st, chrono::Utc::now().timestamp());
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
    let now = chrono::Utc::now().timestamp();
    if delta.is_empty() {
        st.uptime.cleanup_stale_ticks(now, 3600);
        return Ok(());
    }
    let _guard = st.write().await;
    crate::repositories::uptime::flush(&st.pool, &tanggal, &delta).await?;
    // Baru kurangi akumulator setelah DB benar-benar menerima delta.
    st.uptime.deduct(&delta);
    st.uptime.cleanup_stale_ticks(now, 3600);
    Ok(())
}

/// Backup otomatis sesuai setelan `auto_backup_*`; prune file sesuai `auto_cleanup_*`.
async fn harian(st: &Arc<AppState>) -> anyhow::Result<()> {
    let batas_backup = interval_jam(st, "auto_backup_value", "auto_backup_unit", 24.0).await;
    let basi = services::backup::backup_service::latest_age_hours(st);
    if basi.map(|jam| jam >= batas_backup).unwrap_or(true) {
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
    let hapus_hari = ((interval_jam(st, "auto_cleanup_value", "auto_cleanup_unit", 720.0).await
        / 24.0)
        .ceil() as u64)
        .max(1);
    let hari_ini = crate::utils::time::today_local(&tz).format("%Y-%m-%d").to_string();
    static PRUNE_TERAKHIR: std::sync::OnceLock<std::sync::Mutex<String>> = std::sync::OnceLock::new();
    let perlu_prune = {
        let m = PRUNE_TERAKHIR.get_or_init(|| std::sync::Mutex::new(String::new()));
        let mut terakhir = m.lock().unwrap_or_else(|e| e.into_inner());
        if *terakhir == hari_ini {
            false
        } else {
            *terakhir = hari_ini;
            true
        }
    };
    if perlu_prune {
        let _ = tokio::task::spawn_blocking(move || {
            prune_old_files(&logs, hapus_hari, None);
            prune_old_files(&backup, hapus_hari, None);
        })
        .await;
    }
    Ok(())
}

/// Jam dari setelan "nilai + satuan"; `default` bila kosong atau tak sah.
async fn interval_jam(st: &Arc<AppState>, nilai: &str, satuan: &str, default: f64) -> f64 {
    let pengali = match (services::settings::settings_service::get_or(st, satuan, "").await).as_str()
    {
        "detik" => 1.0 / 3600.0,
        "menit" => 1.0 / 60.0,
        "jam" => 1.0,
        "hari" => 24.0,
        "minggu" => 168.0,
        "bulan" => 720.0,
        _ => return default,
    };
    match (services::settings::settings_service::get_or(st, nilai, "").await)
        .trim()
        .parse::<f64>()
    {
        Ok(v) if v > 0.0 => v * pengali,
        _ => default,
    }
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
