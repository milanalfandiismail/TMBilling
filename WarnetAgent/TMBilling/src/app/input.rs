use crate::state::{Modal, TmApp};
use gpui_kit::prelude::*;
use gpui_kit::*;

impl TmApp {
    pub(super) fn on_key(
        &mut self,
        ev: &KeyDownEvent,
        _window: &mut Window,
        cx: &mut Context<Self>,
    ) {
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
