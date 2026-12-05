use crate::api::client::is_emergency_response;
use crate::api::models::{IdentifyResponse, StatusResponse, WarnetConfig};
use crate::polling::AppEvent;

#[derive(Debug, Clone, PartialEq, Default)]
pub struct Session {
    pub nama: String,
    pub grup: String,
    pub pc_kode: String,
    pub is_member: bool,
    pub is_emergency: bool,
}

/// Layar mana yang dirender. Server status yang menentukan, bukan respons login.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum View {
    #[default]
    Kiosk,
    Overlay,
}

/// True saat kartu overlay tampil; dipakai handler close window.
pub static OVERLAY_MODE: std::sync::atomic::AtomicBool =
    std::sync::atomic::AtomicBool::new(false);
/// Polling harus mengirim role admin agar server tidak mematikan mode admin.
pub static ADMIN_MODE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CloseAction {
    Block,
    Minimize,
}

pub fn close_action(overlay: bool) -> CloseAction {
    if overlay {
        CloseAction::Minimize
    } else {
        CloseAction::Block
    }
}

// Hook keyboard wajib hidup di kiosk dan saat PIN AFK, mati di overlay.
// Overlay dapat memakai jendela transparan hanya bila DirectComposition aktif.
// gpui memakai jalur itu kecuali dimatikan lewat env, dan tanpa alpha layar

pub fn hook_should_be_enabled(view: View, modal: Option<Modal>, is_afk: bool) -> bool {
    view == View::Kiosk || is_afk || modal == Some(Modal::AfkPin)
}

/// Modal overlay butuh seluruh layar; jendela kartu 380x268 memotong dialognya.
pub fn modal_fullscreen(view: View, modal: Option<Modal>) -> bool {
    view == View::Overlay && modal.is_some()
}

/// Modal overlay selalu fullscreen: kartu harus hilang dulu supaya layar hitam
/// sempat dilukis sebelum isi modal.
pub fn hold_fullscreen_modal(view: View, modal: Modal) -> bool {
    modal_fullscreen(view, Some(modal))
}

/// Kiosk dan overlay beda bentuk: jendela harus disembunyikan selama resize.
pub fn shape_changed(previous: Option<(bool, bool, usize, bool)>, overlay: bool) -> bool {
    previous.map(|p| p.0) != Some(overlay)
}

pub fn hides_for_transition(shape_changed: bool, modal_hold: bool, hold_resized: bool) -> bool {
    shape_changed || (modal_hold && !hold_resized)
}

fn is_admin_response(status: &str, nama: Option<&str>) -> bool {
    matches!(status, "admin" | "system") || is_emergency_response(status, nama)
}

/// Kredensial darurat dicocokkan offline seperti Tauri: kosong berarti fitur mati.
pub fn emergency_credentials_match(
    user_hash: &str,
    pass_hash: &str,
    stored_user: &str,
    stored_token: &str,
) -> bool {
    !stored_user.is_empty()
        && !stored_token.is_empty()
        && user_hash.eq_ignore_ascii_case(stored_user)
        && pass_hash.eq_ignore_ascii_case(stored_token)
}

pub fn view_for_status(status: &str) -> View {
    match status {
        "kosong" | "error" => View::Kiosk,
        _ => View::Overlay,
    }
}

/// State murni tanpa gpui supaya transisinya bisa dites tanpa window.
#[derive(Default)]
pub struct TmApp {
    pub cfg: Option<WarnetConfig>,
    pub view: View,
    pub session: Option<Session>,
    pub remaining_secs: i64,
    pub shutdown_secs: Option<i64>,
    pub connected: bool,
    pub pc_kode: String,
    pub login: LoginState,
    pub client: Option<crate::api::client::ApiClient>,
    pub focus: Option<gpui_kit::FocusHandle>,
    pub close_hooked: bool,
    /// Jam lokal saat sesi pertama kali terlihat aktif di klien ini.
    pub started_at: Option<String>,
    pub alerts: AlertFlags,
    pub auth_busy: bool,
    /// Layar overlay dipaksa tampil untuk verifikasi visual.
    pub demo_overlay: bool,
    pub overlay_tab: usize,
    /// Sesi AFK dari server; layar penuh terkunci sampai kredensial benar.
    pub is_afk: bool,
    /// Lock lokal baru dikirim, status server yang basi belum boleh membukanya.
    pub afk_pending: bool,
    pub afk_input: String,
    pub afk_error: Option<String>,
    pub afk_busy: bool,
    /// Login sudah diterima server, menunggu status pertama yang mengonfirmasi sesi.
    pub login_pending: bool,
    pub modal: Option<Modal>,
    // dipakai modal konfirmasi power di Task 4
    #[allow(dead_code)]
    /// (window is the small overlay card, modal needs the whole screen)
    pub applied_mode: Option<(bool, bool, usize, bool)>,
    /// Rect terakhir yang benar-benar dipasang ke window.
    pub applied_rect: Option<(i32, i32, i32, i32)>,
    pub saved_rect: Option<(i32, i32, i32, i32)>,
    /// Rect monitor terakhir saat penyesuaian geometri window; jika resolusi berubah, reset applied_mode.
    pub applied_monitor_rect: Option<(i32, i32, i32, i32)>,
    /// Sesi admin/emergency aktif: polling mengirim role admin.
    pub is_admin_session: bool,
    /// SHA-256 kredensial darurat dari registry/config.ini; kosong = fitur mati.
    pub emergency_user: String,
    pub emergency_token: String,
    pub taskbar_guard: Option<crate::platform::window_manager::TaskbarGuard>,
    pub pin: String,
    pub menu_page: usize,
    pub paket_page: usize,
    pub games: Vec<crate::api::models::GameItem>,
    #[allow(dead_code)]
    pub launcher_search: String,
    pub launcher_tab: usize,
    pub member_json: Option<serde_json::Value>,
    /// QRIS asli dari server; tile mock hanya dipakai bila None.
    pub qris_image: Option<std::sync::Arc<gpui_kit::Image>>,
    /// Layar hitam dulu selama transisi modal fullscreen: kartu overlay hilang
    /// sebelum isi modal dilukis.
    pub modal_hold: bool,
    /// Resize jendela sudah dijalankan setelah layar hitam tampil.
    pub hold_resized: bool,
    /// Sisa frame yang boleh ditahan hitam sambil menunggu viewport gpui.
    pub viewport_wait: u8,
    /// Transisi bentuk/modal sedang berjalan; isi ditahan sampai viewport cocok.
    pub vp_guard: bool,
    /// Fase kedip caret; di-toggle timer 530 ms hanya saat ada field aktif.
    pub caret_on: bool,
    /// Penghitung frame untuk jejak diagnostik TM_UI_LOG.
    pub frames: u64,
    /// Ukuran transisi terakhir; hanya dipakai jejak diagnostik.
    pub repaint_target: Option<(i32, i32)>,
}

/// Perintah server yang harus dieksekusi klien (sama dengan polling.rs Tauri).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RemoteAction {
    Lock,
    AfkLock,
    AfkUnlock,
    Shutdown,
    Restart,
}

pub fn remote_action(cmd: &str) -> Option<RemoteAction> {
    match cmd {
        "lock" | "logout" => Some(RemoteAction::Lock),
        "afk_lock" => Some(RemoteAction::AfkLock),
        "afk_unlock" => Some(RemoteAction::AfkUnlock),
        "shutdown" => Some(RemoteAction::Shutdown),
        "restart" => Some(RemoteAction::Restart),
        _ => None,
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum LoginField {
    #[default]
    Username,
    Password,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Alert {
    Min15,
    Min5,
    Min1,
}

/// Flag sekali-per-sesi seperti klien Tauri: reset hanya saat waktu bertambah.
#[derive(Debug, Default, Clone, Copy)]
pub struct AlertFlags {
    pub m15: bool,
    pub m5: bool,
    pub m1: bool,
}

impl AlertFlags {
    pub fn update(&mut self, secs: i64) -> Option<Alert> {
        if secs <= 0 {
            return None;
        }
        // Top-up membuka kembali ambang yang lebih longgar (sama seperti klien Tauri).
        if secs > 900 {
            *self = AlertFlags::default();
        } else if secs > 300 {
            self.m5 = false;
            self.m1 = false;
        } else if secs > 60 {
            self.m1 = false;
        }
        // Pita yang sama dengan klien Tauri: hanya satu peringatan per lintasan.
        if secs <= 900 && secs > 300 && !self.m15 {
            self.m15 = true;
            Some(Alert::Min15)
        } else if secs <= 300 && secs > 60 && !self.m5 {
            self.m5 = true;
            Some(Alert::Min5)
        } else if secs <= 60 && !self.m1 {
            self.m1 = true;
            Some(Alert::Min1)
        } else {
            None
        }
    }
}

/// Polling mengirim menit bulat yang bisa lebih besar dari jam lokal (server baru
/// menurunkan angka tiap menit), jadi kenaikan kecil diabaikan. Hanya top-up
/// (> 1 menit di atas jam lokal) atau sesi yang dipotong jauh yang menimpa jam lokal.
pub fn sync_remaining(current: i64, server_secs: i64) -> i64 {
    if current <= 0 || server_secs > current + 60 || server_secs < current - 120 {
        server_secs
    } else {
        current
    }
}

/// Logout sekali saat waktu habis, termasuk saat layar sedang terkunci.
pub fn should_autolock(remaining: i64, has_session: bool) -> bool {
    remaining <= 0 && has_session
}

/// Timer shutdown hanya berjalan saat tidak ada sesi, dan hanya diarm sekali
/// supaya poll 5 detik tidak mengembalikannya ke nilai awal.
pub fn arm_shutdown(current: Option<i64>, timer: Option<u32>, has_session: bool) -> Option<i64> {
    if has_session {
        return None;
    }
    match timer {
        Some(t) if t > 0 => Some(current.unwrap_or(i64::from(t))),
        _ => None,
    }
}

/// Modal overlay yang sedang terbuka.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Modal {
    Member,
    Menu,
    Paket,
    Launcher,
    Detail(usize),
    QrisFull,
    AfkPin,
    Logout,
    Admin,
    #[allow(dead_code)]
    Power(PowerAction),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PowerAction {
    Restart,
    Shutdown,
}

/// Layar login kiosk. Murni tanpa gpui supaya input bisa dites.
/// Format durasi seperti klien Tauri: "1 jam 30 menit", "30 menit", "Sesi Berakhir".
/// Sesi admin/emergency tidak punya hitung mundur: tampilkan label System.
pub fn timer_text(is_admin: bool, secs: i64) -> String {
    if is_admin {
        "System".to_string()
    } else {
        human_time(secs)
    }
}
pub fn human_time(secs: i64) -> String {
    if secs <= 0 {
        return "Sesi Berakhir".to_string();
    }
    // Server membulatkan sisa menit ke atas (durasi - floor(elapsed)); ceil agar angkanya sama.
    let minutes = (secs + 59) / 60;
    let hours = minutes / 60;
    let rest = minutes % 60;
    match (hours, rest) {
        (0, 0) => "0 menit".to_string(),
        (0, m) => format!("{m} menit"),
        (h, 0) => format!("{h} jam"),
        (h, m) => format!("{h} jam {m} menit"),
    }
}

/// Hasil satu detik hitung mundur shutdown.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShutdownTick {
    Idle,
    Counting(i64),
    Fire,
}

/// Hitung mundur shutdown; nol memicu aksi, bukan berhenti diam.
pub fn tick_shutdown(current: Option<i64>) -> ShutdownTick {
    match current {
        None => ShutdownTick::Idle,
        Some(secs) if secs > 1 => ShutdownTick::Counting(secs - 1),
        Some(_) => ShutdownTick::Fire,
    }
}

/// Sisa waktu lokal berkurang satu detik, tidak pernah negatif.
pub fn tick_remaining(remaining: i64) -> i64 {
    (remaining - 1).max(0)
}

/// Halaman dibulatkan ke atas; daftar kosong tetap satu halaman.
pub fn page_count(total: usize, per_page: usize) -> usize {
    if per_page == 0 {
        return 1;
    }
    let pages = total.div_ceil(per_page);
    if pages == 0 { 1 } else { pages }
}

#[derive(Debug, Default)]
pub struct LoginState {
    pub username: String,
    pub password: String,
    pub field: LoginField,
    pub error: Option<String>,
    pub busy: bool,
    pub admin_user: String,
    pub admin_pass: String,
    pub admin_field: LoginField,
    pub info_tab: usize,
    pub info_page: usize,
}

impl LoginState {
    fn active_mut(&mut self) -> &mut String {
        match self.field {
            LoginField::Username => &mut self.username,
            LoginField::Password => &mut self.password,
        }
    }

    pub fn type_char(&mut self, ch: char) -> bool {
        if ch.is_control() {
            return false;
        }
        self.active_mut().push(ch);
        self.error = None;
        true
    }

    pub fn backspace(&mut self) -> bool {
        if self.active_mut().pop().is_none() {
            return false;
        }
        self.error = None;
        true
    }

    pub fn focus_next(&mut self) {
        self.field = match self.field {
            LoginField::Username => LoginField::Password,
            LoginField::Password => LoginField::Username,
        };
    }
    pub fn focus_prev(&mut self) {
        self.focus_next();
    }

    pub fn can_submit(&self) -> bool {
        !self.busy && !self.username.trim().is_empty() && !self.password.is_empty()
    }

    pub fn masked_password(&self) -> String {
        "*".repeat(self.password.chars().count())
    }

    fn admin_active_mut(&mut self) -> &mut String {
        match self.admin_field {
            LoginField::Username => &mut self.admin_user,
            LoginField::Password => &mut self.admin_pass,
        }
    }

    pub fn admin_type_char(&mut self, ch: char) -> bool {
        if ch.is_control() {
            return false;
        }
        self.admin_active_mut().push(ch);
        self.error = None;
        true
    }

    pub fn admin_backspace(&mut self) -> bool {
        if self.admin_active_mut().pop().is_none() {
            return false;
        }
        self.error = None;
        true
    }

    pub fn admin_focus_next(&mut self) {
        self.admin_field = match self.admin_field {
            LoginField::Username => LoginField::Password,
            LoginField::Password => LoginField::Username,
        };
    }
    pub fn admin_focus_prev(&mut self) {
        self.admin_focus_next();
    }

    pub fn admin_masked(&self) -> String {
        "*".repeat(self.admin_pass.chars().count())
    }

    /// Username di-trim, password apa adanya.
    pub fn admin_credentials(&self) -> (&str, &str) {
        (self.admin_user.trim(), &self.admin_pass)
    }
}

pub fn admin_hotkey_allowed(has_session: bool) -> bool {
    !has_session
}

// dipakai modal konfirmasi power di Task 4
#[allow(dead_code)]
pub fn power_title(action: PowerAction) -> &'static str {
    match action {
        PowerAction::Restart => "Restart komputer?",
        PowerAction::Shutdown => "Matikan komputer?",
    }
}

#[allow(dead_code)]
/// Pesan error login untuk layar kiosk. Status 0 berarti server tidak terjangkau.
pub fn login_error(status: u16, message: Option<&str>) -> String {
    let msg = message.unwrap_or("").trim();
    if status == 0 {
        return "Tidak bisa menghubungi server. Cek koneksi LAN.".into();
    }
    if status == 400 && msg.contains("Waktu habis") {
        return "Waktu bermain habis. Silakan top-up di kasir.".into();
    }
    if !msg.is_empty() {
        return if msg.ends_with('.') {
            msg.to_string()
        } else {
            format!("{msg}.")
        };
    }
    "Gagal masuk. Coba lagi.".into()
}

#[path = "state_impl.rs"]
mod state_impl;
