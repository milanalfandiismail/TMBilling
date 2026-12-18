#![windows_subsystem = "windows"]

mod config;
mod crypto;
mod gui;
mod security;
mod tokens;
mod uninstall;
mod util;

use std::ptr::null_mut;

use winapi::shared::minwindef::HINSTANCE;
use winapi::um::winuser::*;

use crate::util::to_wstring;

fn main() {
    // ========== SECURITY CHECKS (MUST RUN FIRST) ==========
    #[cfg(not(debug_assertions))]
    {
        // Layer 1: Verify process name
        if let Err(e) = security::verify_process_name("TMBilling_Uninstaller.exe") {
            eprintln!("[SECURITY] {}", e);
            std::process::exit(1);
        }

        // Layer 4: Verify file integrity
        if let Err(e) = security::verify_file_integrity() {
            eprintln!("[SECURITY] {}", e);
            eprintln!("[SECURITY] Please reinstall TMBilling");
            std::process::exit(1);
        }

        // Layer 3: Lock executable file (prevent rename/delete while running)
        if let Ok(lock) = security::lock_executable_file() {
            let _ = security::FILE_LOCK.set(lock); // Keep handle alive
        }
    }

    // ========== CONTINUE UNINSTALLER EXECUTION ==========

    // 🔥 PENTING: Paksa working directory ke folder biner berada
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        let _ = std::env::set_current_dir(&exe_dir);
    }

    unsafe {
        let class_name = to_wstring("TMBillingUninstallerClass");
        let wnd_class = WNDCLASSW {
            style: CS_HREDRAW | CS_VREDRAW,
            lpfnWndProc: Some(gui::window_proc),
            cbClsExtra: 0,
            cbWndExtra: 0,
            hInstance: null_mut() as HINSTANCE,
            hIcon: LoadIconW(null_mut(), IDI_APPLICATION),
            hCursor: LoadCursorW(null_mut(), IDC_ARROW),
            hbrBackground: (COLOR_WINDOW + 1) as _,
            lpszMenuName: null_mut(),
            lpszClassName: class_name.as_ptr(),
        };

        RegisterClassW(&wnd_class);

        // Cari ukuran screen untuk menaruh Window tepat di tengah
        let screen_width = GetSystemMetrics(SM_CXSCREEN);
        let screen_height = GetSystemMetrics(SM_CYSCREEN);
        let win_width = 360;
        let win_height = 160;
        let x = (screen_width - win_width) / 2;
        let y = (screen_height - win_height) / 2;

        let hwnd = CreateWindowExW(
            0,
            class_name.as_ptr(),
            to_wstring("TMBilling - Uninstaller").as_ptr(),
            WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU,
            x,
            y,
            win_width,
            win_height,
            null_mut(),
            null_mut(),
            null_mut() as HINSTANCE,
            null_mut(),
        );

        if hwnd != null_mut() {
            ShowWindow(hwnd, SW_SHOW);
            UpdateWindow(hwnd);

            let mut msg = MSG {
                hwnd: null_mut(),
                message: 0,
                wParam: 0,
                lParam: 0,
                time: 0,
                pt: winapi::shared::windef::POINT { x: 0, y: 0 },
            };

            while GetMessageW(&mut msg, null_mut(), 0, 0) > 0 {
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        }
    }
}
