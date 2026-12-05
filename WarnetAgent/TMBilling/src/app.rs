use std::rc::Rc;

use crate::api::client::{to_sha256_hash, ApiClient};
use crate::polling::{self, AppEvent};
use crate::state::{self, Alert, LoginField, PowerAction, TmApp, Modal};
use crate::theme::TM;
use crate::ui::kiosk::header::header;
use crate::ui::kiosk::{info, login, KioskActions};
use crate::ui::overlay::card as overlay_card_mod;
use crate::ui::overlay::{ModalFn, ActFn, OverlayActions, TabFn, ToolFn, ToolId};
use crate::platform::window::overlay_geometry;
use crate::platform::window_manager as wm;
use gpui_kit::prelude::*;
use gpui_kit::*;

impl TmApp {
    pub fn apply(&mut self, event: AppEvent, cx: &mut Context<Self>) {
        let remote = match &event {
            AppEvent::Command(cmd) => crate::state::remote_action(cmd),
            _ => None,
        };
        if let Some(action) = remote {
            match action {
                crate::state::RemoteAction::Lock => {
                    self.session = None;
                    self.is_afk = false;
                    self.afk_pending = false;
                    self.modal = None;
                }
                crate::state::RemoteAction::AfkLock => {
                    self.is_afk = true;
                    self.afk_pending = true;
                    self.modal = None;
                }
                crate::state::RemoteAction::AfkUnlock => {
                    self.is_afk = false;
                    self.afk_pending = false;
                    self.afk_input.clear();
                    self.afk_error = None;
                }
                crate::state::RemoteAction::Shutdown => {
                    // status kosong yang menyertai perintah ini tidak boleh mengarm timer lagi
                    self.shutdown_secs = None;
                    self.run_power(PowerAction::Shutdown, cx);
                    return;
                }
                crate::state::RemoteAction::Restart => {
                    self.shutdown_secs = None;
                    self.run_power(PowerAction::Restart, cx);
                    return;
                }
            }
        }
        let changed = self.reduce(event);
        self.play_alert();
        if changed {
            cx.notify();
        }
    }

    /// Peringatan audio dievaluasi pada tiap detik (bukan hanya saat poll), sama seperti Tauri.
    fn play_alert(&mut self) {
        if self.session.is_none() {
            return;
        }
        if let Some(alert) = self.alerts.update(self.remaining_secs) {
            crate::audio::play(match alert {
                Alert::Min15 => crate::audio::WARNING_15MIN,
                Alert::Min5 => crate::audio::WARNING_5MIN,
                Alert::Min1 => crate::audio::WARNING_1MIN,
            });
        }
    }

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
                    if let Some(client) = app.client.clone() {
                        let (ip, mac) = crate::polling::local_net().unwrap_or_default();
                        cx.spawn(async move |_, _| {
                            let _ = polling::http(async move { client.logout(&ip, &mac).await }).await;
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

    fn submit_login(&mut self, cx: &mut Context<Self>) {
        if self.auth_busy {
            return;
        }
        if !self.login.can_submit() {
            self.login.error = Some("Username dan password wajib diisi.".into());
            cx.notify();
            return;
        }
        let Some(client) = self.client.clone() else {
            self.login.error = Some("Belum terhubung ke server.".into());
            cx.notify();
            return;
        };
        self.login.busy = true;
        self.auth_busy = true;
        self.login.error = None;
        let (ip, mac) = polling::local_net().unwrap_or_default();
        let user = self.login.username.trim().to_string();
        let pass = self.login.password.clone();
        cx.notify();
        cx.spawn(async move |this, cx| {
            let res = polling::http(async move { client.member_login(&ip, &mac, &user, &pass).await }).await;
            this.update(cx, |app, cx| {
                app.login.busy = false;
                match res {
                    Ok(r) if r.success => {
                        app.login.password.clear();
                        app.apply_login_result(true, None);
                        app.login_pending = true;
                        app.refresh_status(cx);
                    }
                    Ok(r) => {
                        let msg = crate::state::login_error(400, r.error.as_deref());
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(crate::api::client::ApiError::Http { status, message }) => {
                        let msg = crate::state::login_error(status, Some(&message));
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(crate::api::client::ApiError::Network(_)) => {
                        let msg = crate::state::login_error(0, None);
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(crate::api::client::ApiError::Parse) => {
                        app.apply_login_result(
                            false,
                            Some("Server mengirim jawaban tidak dikenal. Coba lagi."),
                        );
                    }
                }
                cx.notify();
            })
            .ok();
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

    fn on_key(&mut self, ev: &KeyDownEvent, _window: &mut Window, cx: &mut Context<Self>) {
        self.caret_on = true;
        if self.modal_hold {
            return;
        }
        let key = ev.keystroke.key.as_str();
        // Layar AFK hanya menerima kredensial: F10/F11/Escape sengaja tidak dilayani.
        if self.is_afk {
            match key {
                "backspace" => {
                    self.afk_backspace();
                }
                "enter" => self.submit_afk(cx),
                _ => {
                    if let Some(text) = typed_text(ev) {
                        for ch in text.chars() {
                            self.afk_type_char(ch);
                        }
                    }
                }
            }
            cx.notify();
            return;
        }
        match key {
            "f11" if crate::state::admin_hotkey_allowed(self.session.is_some()) => {
                self.login.admin_user.clear();
                self.login.admin_pass.clear();
                self.login.error = None;
                self.modal = Some(Modal::Admin);
                cx.notify();
                return;
            }
            _ => {}
        }
        if key == "escape" {
            // shortcut: ESC menutup semua modal kecuali PIN (butuh aksi eksplisit)
            if self.modal.is_some_and(|m| m != Modal::AfkPin) {
                self.modal = None;
                cx.notify();
                return;
            }
        }
        match self.modal {
            Some(Modal::AfkPin) => {
                match key {
                    "backspace" => {
                        self.pin.pop();
                    }
                    "enter" => self.submit_pin(cx),
                    _ => {
                        if let Some(text) = typed_text(ev) {
                            for ch in text.chars() {
                                if self.pin.chars().count() < 12 {
                                    self.pin.push(ch);
                                }
                            }
                        }
                    }
                }
                cx.notify();
                return;
            }
            Some(Modal::Admin) => {
                match key {
                    "backspace" => {
                        self.login.admin_backspace();
                    }
                    "enter" => self.submit_admin(cx),
                    _ => {
                        if let Some(text) = typed_text(ev) {
                            for ch in text.chars() {
                                self.login.admin_type_char(ch);
                            }
                        }
                    }
                }
                cx.notify();
                return;
            }
            Some(_) => return,
            None => {}
        }
        match key {
            "backspace" => {
                self.login.backspace();
            }
            "enter" => self.submit_login(cx),
            _ => {
                if let Some(text) = typed_text(ev) {
                    for ch in text.chars() {
                        self.login.type_char(ch);
                    }
                }
            }
        }
        cx.notify();
    }

    fn submit_pin(&mut self, cx: &mut Context<Self>) {
        if self.pin.chars().count() < 4 {
            cx.notify();
            return;
        }
        let pin = self.pin.clone();
        if let Some(client) = self.client.clone() {
            cx.spawn(async move |this, cx| {
                let (ip, mac) = polling::local_net().unwrap_or_default();
                let res = polling::http(async move {
                    client.afk_lock(&ip, &mac, Some(&pin)).await
                })
                .await;
                let _ = this.update(cx, |app, cx| {
                    match res {
                        Ok(()) => {
                            app.begin_afk_lock();
                            app.modal = None;
                            app.pin.clear();
                            // layar hitam 500 ms lagi sebelum layar lock tampil
                            app.hold_screen(cx);
                        }
                        Err(e) => app.afk_error = Some(action_error_text(&e)),
                    }
                    cx.notify();
                });
            })
            .detach();
        } else {
            self.is_afk = true;
            self.afk_pending = true;
            self.modal = None;
            self.pin.clear();
            cx.notify();
        }
    }

    /// Buka kunci AFK dengan password akun member atau PIN guest.
    fn submit_afk(&mut self, cx: &mut Context<Self>) {
        if self.afk_busy {
            return;
        }
        let credential = self.afk_input.trim().to_string();
        if credential.is_empty() {
            self.afk_error = Some("Masukkan password akun atau PIN.".into());
            cx.notify();
            return;
        }
        let Some(client) = self.client.clone() else {
            return;
        };
        self.afk_busy = true;
        cx.spawn(async move |this, cx| {
            let (ip, mac) = polling::local_net().unwrap_or_default();
            let res = polling::http(async move {
                client.afk_unlock(&ip, &mac, &credential).await
            })
            .await;
            let _ = this.update(cx, |app, cx| {
                app.afk_busy = false;
                match res {
                    Ok(()) => {
                        app.is_afk = false;
                        app.afk_pending = false;
                        app.afk_input.clear();
                        app.afk_error = None;
                        app.refresh_status(cx);
                    }
                    Err(e) => app.afk_error = Some(action_error_text(&e)),
                }
                cx.notify();
            });
        })
        .detach();
    }

    /// Mode ditentukan status server; login tidak boleh memindahkan layar sendiri.
    fn refresh_status(&mut self, cx: &mut Context<Self>) {
        let Some(client) = self.client.clone() else {
            return;
        };
        let (ip, mac) = polling::local_net().unwrap_or_default();
        cx.spawn(async move |this, cx| {
            if let Ok(status) = polling::http(async move { client.status(&ip, &mac, false).await }).await {
                let _ = this.update(cx, |app, cx| app.apply(AppEvent::Status(status), cx));
            }
        })
        .detach();
    }

    fn submit_admin(&mut self, cx: &mut Context<Self>) {
        if self.auth_busy {
            return;
        }
        let (ip, mac) = crate::polling::local_net().unwrap_or_default();
        let (user, pass) = self.login.admin_credentials();
        let (user, pass) = (user.to_string(), pass.to_string());
        if user.is_empty() || pass.is_empty() {
            self.login.error = Some("Username dan password wajib diisi.".to_string());
            cx.notify();
            return;
        }
        self.login.error = None;
        // 1:1 Tauri: kredensial darurat dicocokkan offline dulu, server boleh mati.
        if crate::state::emergency_credentials_match(
            &to_sha256_hash(&user),
            &to_sha256_hash(&pass),
            &self.emergency_user,
            &self.emergency_token,
        ) {
            self.enter_admin_session("SYSTEM", "SYSTEM", true);
            self.login.admin_pass.clear();
            self.login.busy = false;
            if let Some(client) = self.client.clone() {
                let name = user.clone();
                let (ip, mac) = (ip.clone(), mac.clone());
                cx.spawn(async move |_, _| {
                    let _ = polling::http(async move {
                        client.emergency_login(&ip, &mac, &name).await
                    })
                    .await;
                })
                .detach();
            }
            cx.notify();
            return;
        }
        self.auth_busy = true;
        let Some(client) = self.client.clone() else {
            self.auth_busy = false;
            self.login.error = Some("Belum terhubung ke server.".into());
            cx.notify();
            return;
        };
        cx.spawn(async move |this, cx| {
            let (ip, mac) = (ip.clone(), mac.clone());
            let result = polling::http(async move {
                client.admin_login(&ip, &mac, &user, &pass).await
            })
            .await;
            this.update(cx, |app, cx| {
                match result {
                    Ok(res) if res.success => {
                        let data = res.user.unwrap_or_default();
                        let nama = data
                            .nama_lengkap
                            .filter(|n| !n.is_empty())
                            .or(data.username)
                            .unwrap_or_else(|| "Admin".to_string());
                        app.enter_admin_session(&nama, "ADMIN", false);
                        app.login.admin_pass.clear();
                        app.login.busy = false;
                    }
                    Ok(res) => {
                        let msg = res
                            .error
                            .unwrap_or_else(|| "Gagal masuk. Coba lagi.".to_string());
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(err) => {
                        let msg = err.to_string();
                        app.apply_login_result(false, Some(&msg));
                    }
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }

    fn overlay_logout(&mut self, cx: &mut Context<Self>) {
        let Some(client) = self.client.clone() else {
            return;
        };
        let (ip, mac) = polling::local_net().unwrap_or_default();
        cx.spawn(async move |this, cx| {
            let _ = polling::http(async move { client.logout(&ip, &mac).await }).await;
            let _ = this.update(cx, |app, cx| {
                app.end_session();
                cx.notify();
            });
        })
        .detach();
    }

    /// Modal yang harus digambar di atas layar kiosk (Admin, Power, AFK, Logout).
    fn modal_frames(&self, cx: &mut Context<Self>) -> Vec<AnyElement> {
        let actions = overlay_actions(cx);
        crate::ui::overlay::modals::render(self, &actions)
            .into_iter()
            .collect()
    }

    fn run_power(&mut self, action: PowerAction, cx: &mut Context<Self>) {
        let flag = match action {
            PowerAction::Restart => "/r",
            PowerAction::Shutdown => "/s",
        };
        // TM_NO_POWER membuat harness/E2E tidak benar-benar mematikan mesin
        if std::env::var("TM_NO_POWER").ok().as_deref() == Some("1") {
            println!("[power] {flag} (dinonaktifkan)");
            cx.notify();
            return;
        }
        if let Err(e) = std::process::Command::new("shutdown")
            .args([flag, "/f", "/t", "0"])
            .spawn()
        {
            println!("[power] gagal menjalankan shutdown: {e}");
        }
        cx.notify();
    }
}

#[path = "app_actions.rs"]
mod app_actions;
pub use app_actions::overlay_actions;
use app_actions::{action_error_text, afk_actions, kiosk_actions};

impl Render for TmApp {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        self.frames += 1;
        if self.frames.is_multiple_of(10) {
            wm::trace(format!("render #{} viewport={:?} target={:?}", self.frames, window.viewport_size(), self.repaint_target));
        }
        if !self.close_hooked {
            self.close_hooked = true;
            window.on_window_should_close(cx, |window, _cx| {
                use std::sync::atomic::Ordering;
                if state::close_action(state::OVERLAY_MODE.load(Ordering::Relaxed))
                    == state::CloseAction::Minimize
                {
                    if let Some(h) = crate::platform::window_manager::hwnd(window) {
                        crate::platform::window_manager::minimize_to_tray(h);
                    }
                }
                // kiosk tidak boleh bisa ditutup: permintaan close selalu ditolak
                false
            });
        }

        let handle = self.focus.get_or_insert_with(|| cx.focus_handle()).clone();
        let actions = kiosk_actions(cx);
        window.focus(&handle, cx);
        self.sync_window(window, cx);
        // gpui memakai viewport lama beberapa frame setelah jendela diubah;
        // selagi itu jangan lukis isi supaya tidak muncul di pojok kiri.
        if let Some((l, t, r, b)) = self.applied_rect {
            let vp = window.viewport_size();
            let stale = (vp.width.as_f32() - (r - l) as f32).abs() > 2.0
                || (vp.height.as_f32() - (b - t) as f32).abs() > 2.0;
            // Hanya transisi bentuk/modal: perubahan tinggi tab tidak perlu
            // ditahan hitam karena isi lama masih ukuran kartu yang sama.
            if stale && self.viewport_wait > 0 && self.vp_guard {
                self.viewport_wait -= 1;
                window.refresh();
                cx.notify();
                return div().size_full().relative().bg(TM.bg);
            }
            self.viewport_wait = 0;
        }
        let compact = window.viewport_size().width < px(1400.0);
        let title = self
            .cfg
            .as_ref()
            .and_then(|c| c.title.clone())
            .unwrap_or_else(|| "TMBilling".to_string());
        let pc = self.pc_kode.clone();
        if self.session.is_none() {
            return div()
                .size_full()
                .relative()
                .bg(TM.bg)
                .px(px(if compact { 20.0 } else { 32.0 }))
                .pt(px(if compact { 20.0 } else { 30.0 }))
                .flex()
                .flex_col()
                .gap(px(0.0))
                .track_focus(&handle)
                .capture_key_down(cx.listener(Self::on_key))
                .child(header(&title, &pc, self.shutdown_secs, compact, &actions))
                .child({
                    let stack = if compact {
                        div().flex().flex_col().gap(px(0.0))
                    } else {
                        div().flex().flex_row().gap(px(48.0))
                    };
                    stack
                        .w_full()
                        .mt(px(if compact { 12.0 } else { 206.0 }))
                        .child(login::screen(self, compact, &actions))
                        .child(info::screen(self, compact, &actions))
                })
                .children(self.modal_frames(cx));
        }
        if self.is_afk && !self.modal_hold {
            return div()
                .size_full()
                .relative()
                .bg(TM.bg)
                .track_focus(&handle)
                .capture_key_down(cx.listener(Self::on_key))
                .child(crate::ui::kiosk::afk::screen(self, &afk_actions(cx)));
        }
        if self.modal_hold {
            return div()
                .size_full()
                .relative()
                .bg(TM.bg)
                .track_focus(&handle)
                .capture_key_down(cx.listener(Self::on_key));
        }
        let vp = window.viewport_size();
        let viewport = (f32::from(vp.width), f32::from(vp.height));
        // The window itself is the card here, so the monitor is what decides the size tier.
        let geom = wm::hwnd(window)
            .and_then(|h| wm::work_area_rect(h).or_else(|| wm::monitor_rect(h)))
            .map(|m| overlay_geometry(((m.right - m.left) as f32, (m.bottom - m.top) as f32)))
            .unwrap_or_else(|| overlay_geometry(viewport));
        let actions_ov = overlay_actions(cx);
        let modal = crate::ui::overlay::modals::render(self, &actions_ov);
        div()
            .size_full()
            .relative()
            .flex()
            .items_start()
            .justify_start()
            .track_focus(&handle)
            .capture_key_down(cx.listener(Self::on_key))
            .child(overlay_card_mod::card(self, geom, &actions_ov))
            .children(modal)
    }
}

/// gpui hanya mengisi `key_char` untuk jalur IME/WM_CHAR; keyboard biasa datang
/// sebagai `key` tunggal, jadi teks jatuh ke situ agar ketikan nyata tetap masuk.
fn typed_text(ev: &KeyDownEvent) -> Option<String> {
    if let Some(text) = ev.keystroke.key_char.as_deref() {
        return Some(text.to_string());
    }
    let key = ev.keystroke.key.as_str();
    if key.chars().count() == 1 && key.chars().all(|c| c.is_ascii_graphic()) {
        return Some(key.to_string());
    }
    None
}
