use super::login::LoginState;
use super::types::{AlertFlags, Modal, Session, View};
use crate::api::models::WarnetConfig;
use crate::qris_cache::QrisGambar;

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
    /// Minta jendela kiosk dipulihkan dari tray dan ditaruh paling atas.
    pub restore_kiosk_pending: bool,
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
    pub qris_image: Option<std::sync::Arc<QrisGambar>>,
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
