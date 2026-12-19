use super::super::*;

impl TmApp {
    /// Hasil login dipakai bersama oleh login member dan admin.
    pub fn apply_login_result(&mut self, ok: bool, err: Option<&str>) {
        self.auth_busy = false;
        if ok {
            self.login.error = None;
            return;
        }
        self.login.error = err
            .map(str::to_string)
            .or_else(|| Some("Gagal masuk. Coba lagi.".to_string()));
    }

    pub fn mask_secret(value: &str) -> String {
        "*".repeat(value.chars().count())
    }
    pub fn pin_masked(&self) -> String {
        Self::mask_secret(&self.pin)
    }
    /// Satu jalur keluar sesi: status server maupun autolock memakai ini.
    pub fn end_session(&mut self) {
        self.session = None;
        self.member_json = None;
        self.is_admin_session = false;
        ADMIN_MODE.store(false, std::sync::atomic::Ordering::Relaxed);
        self.remaining_secs = 0;
        self.modal = None;
        self.pin.clear();
        self.is_afk = false;
        self.afk_pending = false;
        self.afk_input.clear();
        self.afk_error = None;
        self.afk_busy = false;
        self.login.username.clear();
        self.login.password.clear();
        self.login.field = LoginField::Username;
        self.login.admin_user.clear();
        self.login.admin_pass.clear();
        self.login.admin_field = LoginField::Username;
        self.login.error = None;
        self.login.busy = false;
        self.caret_on = true;
        self.saved_rect = None;
        self.modal_hold = false;
        self.hold_resized = true;
    }
    /// Field member; kunci *_display (sudah diformat zona waktu server) menang atas nilai mentah.
    pub fn member_field(&self, key: &str) -> Option<String> {
        let m = self.member_json.as_ref()?;
        let display = String::from(key) + "_display";
        [display.as_str(), key].iter().find_map(|k| {
            m.get(*k)?
                .as_str()
                .filter(|s| !s.trim().is_empty())
                .map(str::to_string)
        })
    }
    /// Login admin/emergency langsung membuka overlay, tidak menunggu polling.
    pub fn enter_admin_session(&mut self, nama: &str, grup: &str, is_emergency: bool) {
        self.session = Some(Session {
            nama: nama.to_string(),
            grup: grup.to_string(),
            pc_kode: self.pc_kode.clone(),
            is_member: false,
            is_emergency,
        });
        self.view = View::Overlay;
        self.is_admin_session = true;
        self.remaining_secs = 999_999;
        self.shutdown_secs = None;
        self.is_afk = false;
        self.afk_pending = false;
        self.afk_input.clear();
        self.afk_error = None;
        self.login_pending = false;
        self.auth_busy = false;
        self.login.error = None;
        self.modal = None;
        ADMIN_MODE.store(true, std::sync::atomic::Ordering::Relaxed);
        if self.started_at.is_none() {
            self.started_at = Some(crate::platform::window::local_hhmm());
        }
    }
}
