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
pub static OVERLAY_MODE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
/// Polling harus mengirim role admin agar server tidak mematikan mode admin.
pub static ADMIN_MODE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CloseAction {
    Block,
    Minimize,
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

/// Hasil satu detik hitung mundur shutdown.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShutdownTick {
    Idle,
    Counting(i64),
    Fire,
}
