use super::types::{CloseAction, Modal, PowerAction, RemoteAction, View};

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
