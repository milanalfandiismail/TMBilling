use super::{handle, restore_from_tray, reveal_hidden};
use std::sync::atomic::{AtomicIsize, Ordering};
use windows::Win32::Foundation::HWND;
use windows::Win32::UI::WindowsAndMessaging::{
    BringWindowToTop, SetForegroundWindow, SetWindowPos, ShowWindow, HWND_TOPMOST, SWP_NOMOVE,
    SWP_NOSIZE, SWP_SHOWWINDOW, SW_SHOW,
};

static LAST: AtomicIsize = AtomicIsize::new(0);

pub fn remember(h: HWND) {
    LAST.store(h.0 as isize, Ordering::Relaxed);
}

/// Paksa jendela TMBilling kembali terlihat di atas aplikasi/game lain.
pub fn force_topmost() -> bool {
    let raw = LAST.load(Ordering::Relaxed);
    if raw == 0 {
        return false;
    }
    let h = handle(raw);
    unsafe {
        let _ = ShowWindow(h, SW_SHOW);
        let _ = SetWindowPos(
            h,
            Some(HWND_TOPMOST),
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
        );
        let _ = SetForegroundWindow(h);
        let _ = BringWindowToTop(h);
    }
    true
}

/// Pulihkan jendela dari tray/hidden lalu pastikan menjadi topmost.
pub fn restore_kiosk_now() -> bool {
    let from_tray = restore_from_tray();
    let _ = reveal_hidden();
    let topmost = force_topmost();
    from_tray || topmost
}