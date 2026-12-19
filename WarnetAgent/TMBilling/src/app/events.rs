use crate::polling::{self, AppEvent};
use crate::state::{Alert, PowerAction, TmApp};
use gpui_kit::prelude::*;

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
                    self.restore_kiosk_pending = true;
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
        self.restore_kiosk_if_pending(cx);
        self.play_alert();
        if changed {
            cx.notify();
        }
    }

    /// Peringatan audio dievaluasi pada tiap detik (bukan hanya saat poll), sama seperti Tauri.
    pub(super) fn play_alert(&mut self) {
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

    pub(super) fn overlay_logout(&mut self, cx: &mut Context<Self>) {
        let Some(client) = self.client.clone() else {
            return;
        };
        let (ip, mac) = polling::local_net().unwrap_or_default();
        cx.spawn(async move |this, cx| {
            let _ = polling::http(async move { client.logout(&ip, &mac).await }).await;
            let _ = this.update(cx, |app, cx| {
                app.end_session();
                app.restore_kiosk_pending = true;
                app.restore_kiosk_if_pending(cx);
                cx.notify();
            });
        })
        .detach();
    }

    pub(super) fn run_power(&mut self, action: PowerAction, cx: &mut Context<Self>) {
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
