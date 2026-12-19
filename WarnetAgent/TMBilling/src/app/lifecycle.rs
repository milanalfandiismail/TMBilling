use crate::api::client::{to_sha256_hash, ApiClient};
use crate::polling;
use crate::state::TmApp;
use gpui_kit::prelude::*;

impl TmApp {
    pub fn start(&mut self, cx: &mut Context<Self>) {
        self.login.info_page = 1;
        self.menu_page = 1;
        self.paket_page = 1;
        self.caret_on = true;
        // Tab is bound by gpui-kit's own focus traversal, so the key listener never sees it:
        // intercept it here and walk our own fields.
        let tab_target = cx.entity().downgrade();
        std::mem::forget(cx.intercept_keystrokes(move |ev, _w, cx| {
            if ev.keystroke.key == "tab" {
                let shift = ev.keystroke.modifiers.shift;
                tab_target
                    .update(cx, |app, cx| app.walk_focus(shift, cx))
                    .ok();
            }
        }));
        // Satu detik per tick: hitung mundur shutdown harus jalan tanpa menunggu polling.
        cx.spawn(async move |this, cx| loop {
            cx.background_executor()
                .timer(std::time::Duration::from_secs(1))
                .await;
            let alive = this.update(cx, |app, cx| {
                let mut dirty = false;
                if app.session.is_some() {
                    let next = crate::state::tick_remaining(app.remaining_secs);
                    if next != app.remaining_secs {
                        let before =
                            crate::state::timer_text(app.is_admin_session, app.remaining_secs);
                        app.remaining_secs = next;
                        app.play_alert();
                        // teks hanya menampilkan menit: jangan repaint tiap detik
                        dirty = crate::state::timer_text(app.is_admin_session, app.remaining_secs)
                            != before;
                    }
                }
                if crate::state::should_autolock(app.remaining_secs, app.session.is_some()) {
                    // sama seperti Tauri: waktu habis = logout, bukan AFK
                    app.end_session();
                    app.restore_kiosk_pending = true;
                    app.restore_kiosk_if_pending(cx);
                    if let Some(client) = app.client.clone() {
                        let (ip, mac) = crate::polling::local_net().unwrap_or_default();
                        cx.spawn(async move |_, _| {
                            let _ =
                                polling::http(async move { client.logout(&ip, &mac).await }).await;
                        })
                        .detach();
                    }
                    dirty = true;
                }
                match crate::state::tick_shutdown(app.shutdown_secs) {
                    crate::state::ShutdownTick::Idle => {}
                    crate::state::ShutdownTick::Counting(next) => {
                        app.shutdown_secs = Some(next);
                        dirty = true;
                    }
                    crate::state::ShutdownTick::Fire => {
                        // clear dulu supaya tidak memicu dua kali
                        app.shutdown_secs = None;
                        app.run_power(crate::state::PowerAction::Shutdown, cx);
                        dirty = true;
                    }
                }
                if dirty {
                    cx.notify();
                }
            });
            if alive.is_err() {
                break;
            }
        })
        .detach();
        if self.demo_overlay {
            return;
        }
        // tab awal dapat dioverride lewat env untuk verifikasi visual
        if std::env::var("TM_INFO_TAB").ok().as_deref() == Some("1") {
            self.login.info_tab = 1;
        }
        // Env wins so a dev machine can point at a sandbox server.
        let cfg = crate::platform::credentials::load();
        self.emergency_user = cfg.emergency_user;
        self.emergency_token = cfg.emergency_token;
        if let Ok(v) = std::env::var("TM_EMERGENCY_USER") {
            self.emergency_user = to_sha256_hash(&v);
        }
        if let Ok(v) = std::env::var("TM_EMERGENCY_TOKEN") {
            self.emergency_token = to_sha256_hash(&v);
        }
        let base_url = std::env::var("TM_SERVER_URL").unwrap_or(cfg.url);
        let api_key = std::env::var("TM_CLIENT_KEY").unwrap_or(cfg.api_key);
        let client = ApiClient::new(base_url, api_key);
        self.client = Some(client.clone());
        let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel();
        polling::spawn_runtime(client, tx);
        cx.spawn(async move |this, cx| {
            while let Some(event) = rx.recv().await {
                if this.update(cx, |app, cx| app.apply(event, cx)).is_err() {
                    break;
                }
            }
        })
        .detach();
        // Kedip caret 530 ms, hanya saat ada field aktif supaya overlay idle tidak render.
        cx.spawn(async move |this, cx| loop {
            cx.background_executor()
                .timer(std::time::Duration::from_millis(530))
                .await;
            let alive = this.update(cx, |app, cx| {
                if app.caret_active() {
                    app.caret_on = !app.caret_on;
                    cx.notify();
                }
            });
            if alive.is_err() {
                break;
            }
        })
        .detach();
    }

    fn walk_focus(&mut self, shift: bool, cx: &mut Context<Self>) {
        if self.is_afk {
            return;
        }
        match (self.modal, shift) {
            (Some(crate::state::Modal::Admin), true) => self.login.admin_focus_prev(),
            (Some(crate::state::Modal::Admin), false) => self.login.admin_focus_next(),
            (Some(_), _) => return,
            (None, true) => self.login.focus_prev(),
            (None, false) => self.login.focus_next(),
        }
        self.caret_on = true;
        cx.notify();
    }
}
