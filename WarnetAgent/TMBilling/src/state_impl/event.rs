use super::super::*;

impl TmApp {
    #[cfg(test)]
    pub(crate) fn apply_status_for_test(&mut self, status: crate::api::models::StatusResponse) {
        self.apply_status(status);
    }

    pub fn reduce(&mut self, event: AppEvent) -> bool {
        match event {
            AppEvent::Config(cfg) => {
                self.cfg = Some(cfg);
                true
            }
            AppEvent::Identified(res) => self.apply_identify(res),
            AppEvent::Status(status) => {
                self.member_json = status.member.clone();
                self.apply_status(status)
            }
            AppEvent::Command(_) => false,
            AppEvent::Games(games) => {
                let changed = self.games.len() != games.len();
                self.games = games;
                changed
            }
            AppEvent::Qris(gambar) => {
                let changed = match (&self.qris_image, &gambar) {
                    (Some(old), Some(new)) => {
                        !std::sync::Arc::ptr_eq(&old.image, &new.image)
                    }
                    (None, None) => false,
                    _ => true,
                };
                if changed {
                    self.qris_image = gambar;
                }
                changed
            }
        }
    }

    fn apply_identify(&mut self, res: IdentifyResponse) -> bool {
        if !res.valid {
            return false;
        }
        let was_offline = !self.connected;
        self.connected = true;
        if let Some(kode) = res.pc_kode {
            self.pc_kode = kode;
        }
        was_offline
    }

    fn apply_status(&mut self, status: StatusResponse) -> bool {
        let had_session = self.session.is_some();
        let admin_resp = is_admin_response(&status.status, status.nama.as_deref());
        self.connected = true;
        self.view = view_for_status(&status.status);
        match status.status.as_str() {
            "kosong" | "error" => {
                // Poll kosong saat kiosk idle tidak boleh menghapus ketikan yang
                // sedang berjalan; bersihkan hanya jika memang ada sesi.
                if self.session.is_some() || self.is_admin_session {
                    self.end_session();
                } else {
                    self.remaining_secs = 0;
                    self.is_afk = false;
                    self.afk_pending = false;
                    self.afk_input.clear();
                    self.afk_error = None;
                }
                if had_session {
                    self.restore_kiosk_pending = true;
                }
                self.shutdown_secs = arm_shutdown(self.shutdown_secs, status.shutdown_timer, false);
            }
            _ => {
                self.login_pending = false;
                self.session = Some(Session {
                    is_emergency: is_emergency_response(&status.status, status.nama.as_deref()),
                    nama: status.nama.unwrap_or_default(),
                    grup: status.grup.unwrap_or_default(),
                    pc_kode: status.pc_kode.unwrap_or_default(),
                    is_member: status.is_member.unwrap_or(false),
                });
                if self.started_at.is_none() {
                    self.started_at = Some(crate::platform::window::local_hhmm());
                }
                self.is_admin_session = admin_resp;
                if let Some(mulai) = status.mulai.clone() {
                    self.started_at = Some(mulai);
                }
                self.sync_afk(status.is_afk.unwrap_or(false));
                if !had_session {
                    self.alerts = AlertFlags::default();
                    self.remaining_secs = 0;
                }
                // sisa_detik eksak bila server baru; server lama hanya kirim menit
                let server_secs = status
                    .sisa_detik
                    .or_else(|| status.sisa_waktu.map(|m| i64::from(m) * 60))
                    .unwrap_or(0);
                // Admin/emergency tidak dibatasi waktu (Tauri: 999999 detik).
                self.remaining_secs = if admin_resp {
                    999_999
                } else {
                    sync_remaining(self.remaining_secs, server_secs)
                };
                self.shutdown_secs = None;
                self.restore_kiosk_pending = false;
            }
        }
        ADMIN_MODE.store(admin_resp, std::sync::atomic::Ordering::Relaxed);
        true
    }
}
