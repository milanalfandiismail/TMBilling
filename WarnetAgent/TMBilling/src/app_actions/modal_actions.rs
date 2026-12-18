use crate::polling;
use crate::state::{Modal, TmApp};
use crate::ui::overlay::ToolId;
use gpui_kit::prelude::*;

impl TmApp {
    /// Buka modal lewat satu pintu: modal fullscreen memegang layar hitam 500 ms.
    pub(super) fn show_modal(&mut self, modal: Modal, cx: &mut Context<Self>) {
        self.modal = Some(modal);
        let hold = crate::state::hold_fullscreen_modal(self.view, modal);
        self.hold_resized = !hold;
        if hold {
            self.hold_screen(cx);
        }
    }

    pub(super) fn run_tool(&mut self, tool: ToolId, cx: &mut Context<Self>) {
        if tool == ToolId::Lock {
            self.lock_afk(cx);
            return;
        }
        if tool == ToolId::Menu {
            self.menu_page = 1;
            self.show_modal(Modal::Menu, cx);
            return;
        }
        if tool == ToolId::Paket {
            self.paket_page = 1;
            self.show_modal(Modal::Paket, cx);
            return;
        }
        if let Some((exe, args)) = crate::ui::overlay::tool_command(tool) {
            let _ = std::process::Command::new(exe).args(args).spawn();
        }
    }

    /// Sama seperti Tauri: member langsung terkunci, guest memilih PIN dulu.
    pub(super) fn lock_afk(&mut self, cx: &mut Context<Self>) {
        let member = self.session.as_ref().map(|s| s.is_member).unwrap_or(false);
        if !member {
            self.pin.clear();
            self.afk_error = None;
            self.show_modal(Modal::AfkPin, cx);
            return;
        }
        self.begin_afk_lock();
        // Sama seperti modal fullscreen: layar hitam 500 ms dulu, baru isinya.
        self.hold_screen(cx);
        let Some(client) = self.client.clone() else {
            cx.notify();
            return;
        };
        cx.spawn(async move |this, cx| {
            let (ip, mac) = polling::local_net().unwrap_or_default();
            let res = polling::http(async move { client.afk_lock(&ip, &mac, None).await }).await;
            let _ = this.update(cx, |app, cx| {
                if let Err(e) = res {
                    app.is_afk = false;
                    app.afk_pending = false;
                    app.afk_error = Some(action_error_text(&e));
                }
                cx.notify();
            });
        })
        .detach();
    }
}

pub(in crate::app) fn action_error_text(err: &crate::api::client::ApiError) -> String {
    use crate::api::client::ApiError;
    match err {
        ApiError::Http { message, .. } if !message.is_empty() => message.clone(),
        ApiError::Network(_) => "Tidak bisa menghubungi server. Cek koneksi LAN.".into(),
        _ => "Gagal memproses permintaan. Coba lagi.".into(),
    }
}
