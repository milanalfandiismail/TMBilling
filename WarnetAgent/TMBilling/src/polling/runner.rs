use std::time::{Duration, Instant};

use tokio::sync::mpsc::UnboundedSender;

use crate::api::client::ApiClient;
use crate::api::models::{IdentifyResponse, StatusResponse, WarnetConfig};
use crate::qris_cache::QrisGambar;
use gpui_kit::ImageFormat;

/// Server hanya menerima 1/5/10 detik; nilai lain jatuh ke default (sama dengan polling.rs lama).
pub(super) const DEFAULT_INTERVAL: u64 = 5;
const HEALTHY_CONFIG_INTERVAL: u64 = 60;
const FAILED_CONFIG_INTERVAL: u64 = 5;

pub enum AppEvent {
    Identified(IdentifyResponse),
    Status(StatusResponse),
    Config(WarnetConfig),
    #[allow(dead_code)]
    Command(String),
    Qris(Option<std::sync::Arc<QrisGambar>>),
    #[allow(dead_code)]
    Games(Vec<crate::api::models::GameItem>),
}

pub fn next_interval(ok: bool, hint: Option<u64>) -> u64 {
    match hint {
        Some(h) if ok && matches!(h, 1 | 5 | 10) => h,
        _ => DEFAULT_INTERVAL,
    }
}

pub fn config_interval(healthy: bool) -> u64 {
    if healthy {
        HEALTHY_CONFIG_INTERVAL
    } else {
        FAILED_CONFIG_INTERVAL
    }
}

pub fn format_remaining(secs: i64) -> String {
    let s = secs.max(0);
    let (h, m, sec) = (s / 3600, (s % 3600) / 60, s % 60);
    if h > 0 {
        format!("{h}:{m:02}:{sec:02}")
    } else {
        format!("{m:02}:{sec:02}")
    }
}

pub fn local_net() -> Option<(String, String)> {
    let ip = local_ip_address::local_ip().ok()?.to_string();
    let mac = mac_address::get_mac_address().ok()??.to_string();
    Some((ip, mac))
}

/// Satu putaran identifikasi lalu polling tanpa henti; UI hanya menerima event.
pub async fn run(client: ApiClient, tx: UnboundedSender<AppEvent>) {
    let mut interval = DEFAULT_INTERVAL;
    let mut config_healthy = false;
    let mut last_config = Instant::now() - Duration::from_secs(3600);

    match local_net() {
        Some((ip, _)) => println!("[poll] mulai ip={ip}"),
        None => println!("[poll] jaringan tidak terdeteksi"),
    }

    let mut identified = false;

    loop {
        if let Some((ip, mac)) = local_net() {
            if !identified {
                match client.identify(&ip, &mac).await {
                    Ok(res) => {
                        identified = true;
                        println!("[poll] identify valid={} pc={:?}", res.valid, res.pc_kode);
                        let _ = tx.send(AppEvent::Identified(res));
                    }
                    Err(e) => {
                        println!("[poll] identify belum berhasil (akan dicoba lagi): {e}");
                    }
                }
            }

            let admin = crate::state::ADMIN_MODE.load(std::sync::atomic::Ordering::Relaxed);
            match client.status(&ip, &mac, admin).await {
                Ok(status) => {
                    println!(
                        "[poll] ok status={} sisa={:?} shutdown={:?}",
                        status.status, status.sisa_waktu, status.shutdown_timer
                    );
                    interval = next_interval(true, status.polling_interval);
                    if let Some(cmd) = status.command.clone() {
                        crate::update::catat(&format!("[poll] command diterima: {cmd}"));
                        if cmd == "screenshot" {
                            let shot_client = client.clone();
                            let shot_ip = ip.clone();
                            tokio::spawn(async move {
                                if let Err(e) = crate::platform::screenshot::take_and_upload(
                                    &shot_client,
                                    &shot_ip,
                                )
                                .await
                                {
                                    println!("[screenshot] gagal: {e}");
                                }
                            });
                        }
                        if cmd == "update" {
                            let upd_client = client.clone();
                            tokio::spawn(async move {
                                if let Err(e) = crate::update::install(&upd_client).await {
                                    crate::update::catat(&format!("[update] gagal: {e}"));
                                }
                            });
                        }
                        let _ = tx.send(AppEvent::Command(cmd));
                    }
                    let _ = tx.send(AppEvent::Status(status));
                }
                Err(e) => {
                    println!("[poll] error: {e}");
                    interval = DEFAULT_INTERVAL;
                }
            }
        }

        if last_config.elapsed() >= Duration::from_secs(config_interval(config_healthy)) {
            match client.warnet_config().await {
                Ok(cfg) => {
                    config_healthy = true;
                    if let Some(src) = cfg.qris_url.clone() {
                        let belum_pernah = crate::qris_cache::last_for(&src).is_none();
                        match client.qris_bytes(&src).await {
                            Some(bytes) => {
                                crate::qris_cache::remember(&src, &bytes);
                                let format = if src.to_lowercase().ends_with(".jpg")
                                    || src.to_lowercase().ends_with(".jpeg")
                                {
                                    ImageFormat::Jpeg
                                } else {
                                    ImageFormat::Png
                                };
                                let gambar = crate::qris_cache::decoded(&src, format, &bytes);
                                let _ = tx.send(AppEvent::Qris(Some(gambar)));
                            }
                            // Unduhan gagal untuk QRIS yang belum pernah tampil:
                            // jangan pakai QRIS lama, kembali ke preview kosong.
                            None if belum_pernah => {
                                let _ = tx.send(AppEvent::Qris(None));
                            }
                            None => {}
                        }
                    }
                    let _ = tx.send(AppEvent::Config(cfg));
                }
                Err(e) => {
                    config_healthy = false;
                    println!("[poll] config gagal: {e}");
                }
            }
            last_config = Instant::now();
        }

        tokio::time::sleep(Duration::from_secs(interval)).await;
    }
}
