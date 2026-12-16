use super::app_actions::action_error_text;
use crate::polling::{self, AppEvent};
use crate::state::TmApp;
use gpui_kit::prelude::*;

impl TmApp {
    pub(super) fn submit_pin(&mut self, cx: &mut Context<Self>) {
        if self.pin.chars().count() < 4 {
            cx.notify();
            return;
        }
        let pin = self.pin.clone();
        if let Some(client) = self.client.clone() {
            cx.spawn(async move |this, cx| {
                let (ip, mac) = polling::local_net().unwrap_or_default();
                let res =
                    polling::http(async move { client.afk_lock(&ip, &mac, Some(&pin)).await })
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

    pub(super) fn submit_afk(&mut self, cx: &mut Context<Self>) {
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
            let res =
                polling::http(async move { client.afk_unlock(&ip, &mac, &credential).await }).await;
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

    pub(super) fn refresh_status(&mut self, cx: &mut Context<Self>) {
        let Some(client) = self.client.clone() else {
            return;
        };
        let (ip, mac) = polling::local_net().unwrap_or_default();
        cx.spawn(async move |this, cx| {
            if let Ok(status) =
                polling::http(async move { client.status(&ip, &mac, false).await }).await
            {
                let _ = this.update(cx, |app, cx| app.apply(AppEvent::Status(status), cx));
            }
        })
        .detach();
    }
}
