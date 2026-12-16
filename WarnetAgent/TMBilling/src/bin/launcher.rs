#![windows_subsystem = "windows"]

use gpui_kit::prelude::*;
use gpui_kit::*;
use single_instance::SingleInstance;

use app::LauncherApp;
use tmbilling_core::platform::window::work_area_bounds;

#[path = "launcher/app.rs"]
mod app;

fn main() {
    let instance = SingleInstance::new("TMGameLauncher_SingleInstance");
    if let Ok(ref inst) = instance {
        if !inst.is_single() {
            // Jika sudah berjalan, bawa ke depan dan keluar
            #[cfg(windows)]
            {
                use windows::core::PCWSTR;
                use windows::Win32::Foundation::HWND;
                use windows::Win32::UI::WindowsAndMessaging::{
                    FindWindowW, SetForegroundWindow, ShowWindow, SW_RESTORE,
                };
                let title: Vec<u16> = "TM Game Launcher ".encode_utf16().collect();
                if let Ok(hwnd) = unsafe { FindWindowW(PCWSTR::null(), PCWSTR(title.as_ptr())) } {
                    if hwnd != HWND::default() {
                        let _ = unsafe { ShowWindow(hwnd, SW_RESTORE) };
                        let _ = unsafe { SetForegroundWindow(hwnd) };
                    }
                }
            }
            return;
        }
    }

    gpui_kit::application().run(move |cx: &mut App| {
        gpui_kit::init(cx);
        let (work_w, work_h) = work_area_bounds();
        let bounds = Bounds::new(point(px(0.0), px(0.0)), size(px(work_w), px(work_h)));

        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            titlebar: None,
            window_background: WindowBackgroundAppearance::Opaque,
            focus: true,
            show: true,
            kind: WindowKind::Normal,
            is_movable: false,
            ..Default::default()
        };

        if let Err(e) = cx.open_window(options, |window, cx| {
            if let Some(h) = tmbilling_core::platform::window_manager::hwnd(window) {
                tmbilling_core::platform::single_instance::activate_window(h);
            }
            cx.new(LauncherApp::new)
        }) {
            eprintln!("[launcher] open_window gagal: {e}");
        }
    });
}
