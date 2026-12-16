use std::time::Duration;

use gpui_kit::prelude::*;

use tmbilling_core::api::client::ApiClient;
use tmbilling_core::platform::credentials;
use tmbilling_core::poster_cache;

use super::{LauncherApp, LauncherModal};

impl LauncherApp {
    pub(crate) fn new(cx: &mut Context<Self>) -> Self {
        let cfg = credentials::load();
        let client = ApiClient::new(&cfg.url, &cfg.api_key);

        let app = Self {
            games: Vec::new(),
            search_query: String::new(),
            active_tab: 0,
            pc_kode: String::new(),
            time_countdown: "--:--:--".to_string(),
            remaining_secs: 0,
            is_admin: false,
            search_focused: false,
            caret_on: true,
            focus_handle: cx.focus_handle(),
            active_modal: None,
            modal_epoch: 0,
        };

        // Fetch games pertama kali (menggunakan Tokio runtime tmbilling_core::polling::http)
        let client_clone = client.clone();
        let server_url = cfg.url.clone();
        cx.spawn(async move |this, cx| {
            let res = tmbilling_core::polling::http(async move {
                let games_res = client_clone.games().await;
                if let Ok(ref games) = games_res {
                    for item in games {
                        if let Some(ref icon_url) = item.icon_url {
                            if poster_cache::get_poster(icon_url).is_none() {
                                if let Some(bytes) = client_clone.fetch_image_bytes(icon_url).await {
                                    poster_cache::store_poster_auto(icon_url, &bytes);
                                }
                            }
                        }
                    }
                }
                games_res
            }).await;

            match res {
                Ok(games) => {
                    let _ = this.update(cx, |app, cx| {
                        app.games = games;
                        cx.notify();
                    });
                }
                Err(e) => {
                    let err_msg = format!("Gagal memuat katalog: {e}. Periksa koneksi ke server billing ({server_url})");
                    let _ = this.update(cx, |app, cx| {
                        app.active_modal = Some(LauncherModal::Error {
                            title: "Gagal Memuat Katalog".into(),
                            message: err_msg,
                        });
                        cx.notify();
                    });
                }
            }
        }).detach();

        // Background polling dinamis yang identik dengan overlay (1s / 5s / 10s dari server)
        let client_poll = client.clone();
        cx.spawn(async move |this, cx| {
            let mut interval = tmbilling_core::polling::next_interval(true, None);
            loop {
                if let Some((ip, mac)) = tmbilling_core::polling::local_net() {
                    let client_inner = client_poll.clone();
                    let ip_c = ip.clone();
                    let mac_c = mac.clone();
                    let status_res = tmbilling_core::polling::http(async move {
                        client_inner.status_launcher(&ip_c, &mac_c).await
                    })
                    .await;

                    if let Ok(status) = status_res {
                        interval =
                            tmbilling_core::polling::next_interval(true, status.polling_interval);
                        let updated = this.update(cx, |app, cx| {
                            if let Some(ref kode) = status.pc_kode {
                                app.pc_kode = kode.clone();
                            }
                            let is_admin = status.status == "admin" || status.status == "system";
                            // Server mengirim sisa_detik (jika ada) atau sisa_waktu dalam MENIT (* 60)
                            let server_secs = status
                                .sisa_detik
                                .or_else(|| status.sisa_waktu.map(|m| i64::from(m) * 60))
                                .unwrap_or(0);
                            let rem = if is_admin {
                                999_999
                            } else {
                                tmbilling_core::state::sync_remaining(
                                    app.remaining_secs,
                                    server_secs,
                                )
                            };
                            app.is_admin = is_admin;
                            app.remaining_secs = rem;
                            app.time_countdown = tmbilling_core::state::timer_text(is_admin, rem);
                            cx.notify();
                        });
                        if updated.is_err() {
                            break;
                        }
                    }
                }
                cx.background_executor()
                    .timer(Duration::from_secs(interval))
                    .await;
            }
        })
        .detach();

        // Local 1-second countdown tick agar hitung mundur halus di antara interval polling
        cx.spawn(async move |this, cx| loop {
            cx.background_executor().timer(Duration::from_secs(1)).await;
            let updated = this.update(cx, |app, cx| {
                if !app.is_admin {
                    if app.remaining_secs > 0 {
                        let before_text = app.time_countdown.clone();
                        app.remaining_secs = app.remaining_secs.saturating_sub(1);
                        let new_text = tmbilling_core::state::timer_text(false, app.remaining_secs);
                        if new_text != before_text {
                            app.time_countdown = new_text;
                            cx.notify();
                        }
                    } else if app.time_countdown != "--:--:--"
                        && app.time_countdown != "Sesi Berakhir"
                    {
                        app.time_countdown = tmbilling_core::state::timer_text(false, 0);
                        cx.notify();
                    }
                }
            });
            if updated.is_err() {
                break;
            }
        })
        .detach();

        // Caret blinking timer (500ms) saat search_focused aktif
        cx.spawn(async move |this, cx| loop {
            cx.background_executor()
                .timer(Duration::from_millis(500))
                .await;
            let updated = this.update(cx, |app, cx| {
                if app.search_focused {
                    app.caret_on = !app.caret_on;
                    cx.notify();
                }
            });
            if updated.is_err() {
                break;
            }
        })
        .detach();

        app
    }
}
