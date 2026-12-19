use std::sync::atomic::{AtomicIsize, Ordering};
use windows::Win32::Foundation::HWND;
use windows::Win32::Graphics::Gdi::{
    RedrawWindow, RDW_ALLCHILDREN, RDW_INVALIDATE, RDW_UPDATENOW,
};
use windows::Win32::UI::WindowsAndMessaging::{
    BringWindowToTop, SetForegroundWindow, SetWindowPos, ShowWindow, HWND_TOPMOST,
    SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER, SWP_NOSIZE, SW_HIDE, SW_SHOW,
};

use super::{handle, set_taskbar_visibility};

/// Sembunyikan window selama transisi geometri; gpui masih melukis viewport lama
/// beberapa frame setelah SetWindowPos, jadi frame itu tidak boleh terlihat.
pub fn hide(h: HWND) {
    HIDDEN.store(h.0 as isize, Ordering::Relaxed);
    unsafe {
        let _ = ShowWindow(h, SW_HIDE);
    }
}
/// Window yang disembunyikan untuk transisi; 0 bila sedang tampil.
static HIDDEN: AtomicIsize = AtomicIsize::new(0);
/// Tampilkan lagi bila masih disembunyikan (jaring pengaman).
pub fn reveal_hidden() -> bool {
    let h = HIDDEN.swap(0, Ordering::Relaxed);
    if h == 0 {
        return false;
    }
    reveal(HWND(h as *mut core::ffi::c_void));
    true
}

/// Tampilkan lagi setelah viewport gpui sudah sama dengan ukuran window baru.
pub fn reveal(h: HWND) {
    HIDDEN.store(0, Ordering::Relaxed);
    unsafe {
        let _ = ShowWindow(h, SW_SHOW);
        let _ = SetWindowPos(
            h,
            Some(HWND_TOPMOST),
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER,
        );
        let _ = SetForegroundWindow(h);
        let _ = BringWindowToTop(h);
        // Paksa surface langsung dilukis ulang agar frame hitam lama tidak bertahan.
        let _ = RedrawWindow(
            Some(h),
            None,
            None,
            RDW_INVALIDATE | RDW_UPDATENOW | RDW_ALLCHILDREN,
        );
    }
}

/// Window yang sedang disembunyikan ke tray; 0 bila tidak ada.
static MINIMIZED: AtomicIsize = AtomicIsize::new(0);

/// Minimize overlay: sembunyikan dari taskbar, sisakan ikon tray.
pub fn is_minimized() -> bool {
    MINIMIZED.load(std::sync::atomic::Ordering::Relaxed) != 0
}

pub fn minimize_to_tray(h: HWND) {
    MINIMIZED.store(h.0 as isize, Ordering::Relaxed);
    hide(h);
}
/// Kembalikan window yang disembunyikan ke tray. False bila tidak ada.
pub fn restore_from_tray() -> bool {
    let raw = MINIMIZED.swap(0, Ordering::Relaxed);
    if raw == 0 {
        return false;
    }
    reveal(handle(raw));
    true
}

/// Release the desktop from kiosk mode even if the process is killed by a panic.
pub struct TaskbarGuard;

impl Drop for TaskbarGuard {
    fn drop(&mut self) {
        set_taskbar_visibility(true);
    }
}
