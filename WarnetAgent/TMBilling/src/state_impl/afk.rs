use super::super::*;

impl TmApp {
    /// Kunci layar sekarang tanpa menunggu server (member tidak memakai PIN).
    pub fn begin_afk_lock(&mut self) {
        self.is_afk = true;
        self.afk_pending = true;
        self.afk_input.clear();
        self.afk_error = None;
    }

    /// is_afk dari server menang, kecuali satu status basi setelah lock lokal.
    pub fn sync_afk(&mut self, server_afk: bool) {
        if server_afk {
            self.is_afk = true;
            self.afk_pending = false;
        } else if !self.afk_pending {
            self.is_afk = false;
            self.afk_input.clear();
            self.afk_error = None;
        }
    }

    pub fn afk_type_char(&mut self, ch: char) -> bool {
        if ch.is_control() || self.afk_input.chars().count() >= 64 {
            return false;
        }
        self.afk_input.push(ch);
        self.afk_error = None;
        true
    }

    pub fn afk_backspace(&mut self) -> bool {
        if self.afk_input.pop().is_none() {
            return false;
        }
        self.afk_error = None;
        true
    }

    /// Caret hanya relevan saat ada field yang bisa diketik; overlay idle tidak render.
    pub fn caret_active(&self) -> bool {
        self.is_afk
            || self.session.is_none()
            || matches!(self.modal, Some(Modal::AfkPin) | Some(Modal::Admin))
    }
}
