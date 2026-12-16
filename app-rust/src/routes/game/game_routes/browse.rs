use crate::middleware::auth::{admin_only, Kasir};
use crate::utils::http;
use axum::response::Response;
#[cfg(windows)]
use serde_json::json;

#[cfg(windows)]
fn open_file_dialog() -> Result<Option<String>, String> {
    use std::ptr;
    use windows_sys::Win32::System::Com::{
        CoInitializeEx, CoUninitialize, COINIT_APARTMENTTHREADED,
    };
    use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows_sys::Win32::System::StationsAndDesktops::{
        CloseDesktop, OpenDesktopW, SetThreadDesktop,
    };
    use windows_sys::Win32::System::Threading::{AttachThreadInput, GetCurrentThreadId};
    use windows_sys::Win32::UI::Controls::Dialogs::{
        CommDlgExtendedError, GetOpenFileNameW, OFN_FILEMUSTEXIST, OFN_NOCHANGEDIR,
        OFN_PATHMUSTEXIST, OPENFILENAMEW,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DestroyWindow, GetForegroundWindow, GetWindowThreadProcessId,
        SetForegroundWindow, SetWindowPos, HWND_TOPMOST, SWP_NOMOVE, SWP_NOSIZE, SWP_SHOWWINDOW,
        WS_EX_TOOLWINDOW, WS_EX_TOPMOST, WS_POPUP,
    };

    // Jika server dijalankan dari sub-desktop terisolasi, tempelkan thread ke desktop Default user.
    let desk_name: Vec<u16> = "Default\0".encode_utf16().collect();
    const DESKTOP_ACCESS: u32 = 0x000F_01FF;
    let hdesk = unsafe { OpenDesktopW(desk_name.as_ptr(), 0, 0, DESKTOP_ACCESS) };
    if !hdesk.is_null() {
        unsafe { SetThreadDesktop(hdesk) };
    }

    let hr = unsafe { CoInitializeEx(ptr::null(), COINIT_APARTMENTTHREADED as u32) };

    // Buat owner HWND topmost di posisi tengah layar dan paksa foreground agar dialog tampil di atas browser.
    let cls: Vec<u16> = "STATIC\0".encode_utf16().collect();
    let empty: Vec<u16> = "\0".encode_utf16().collect();
    let hinst = unsafe { GetModuleHandleW(ptr::null()) };
    let hwnd = unsafe {
        CreateWindowExW(
            WS_EX_TOPMOST | WS_EX_TOOLWINDOW,
            cls.as_ptr(),
            empty.as_ptr(),
            WS_POPUP,
            0,
            0,
            0,
            0,
            ptr::null_mut(),
            ptr::null_mut(),
            hinst,
            ptr::null(),
        )
    };
    if !hwnd.is_null() {
        unsafe {
            let fg = GetForegroundWindow();
            let fg_tid = if !fg.is_null() {
                GetWindowThreadProcessId(fg, ptr::null_mut())
            } else {
                0
            };
            let cur_tid = GetCurrentThreadId();
            let attached =
                fg_tid != 0 && fg_tid != cur_tid && AttachThreadInput(cur_tid, fg_tid, 1) != 0;
            SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
            );
            SetForegroundWindow(hwnd);
            if attached {
                AttachThreadInput(cur_tid, fg_tid, 0);
            }
        }
    }

    let filter: Vec<u16> =
        "Semua File (*.*)\0*.*\0Aplikasi & Script (*.exe;*.bat;*.cmd;*.lnk)\0*.exe;*.bat;*.cmd;*.lnk\0\0"
            .encode_utf16()
            .collect();
    let title: Vec<u16> = "Pilih Launcher File\0".encode_utf16().collect();
    let mut buf = vec![0u16; 4096];

    let mut ofn: OPENFILENAMEW = unsafe { std::mem::zeroed() };
    ofn.lStructSize = std::mem::size_of::<OPENFILENAMEW>() as u32;
    ofn.hwndOwner = hwnd;
    ofn.lpstrFilter = filter.as_ptr();
    ofn.nFilterIndex = 1;
    ofn.lpstrFile = buf.as_mut_ptr();
    ofn.nMaxFile = buf.len() as u32;
    ofn.lpstrTitle = title.as_ptr();
    ofn.Flags = OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR;

    let ok = unsafe { GetOpenFileNameW(&mut ofn) };
    let err = if ok == 0 {
        unsafe { CommDlgExtendedError() }
    } else {
        0
    };

    if !hwnd.is_null() {
        unsafe { DestroyWindow(hwnd) };
    }
    if hr == 0 || hr == 1 {
        unsafe { CoUninitialize() };
    }
    if !hdesk.is_null() {
        unsafe { CloseDesktop(hdesk) };
    }

    if ok == 0 {
        if err != 0 {
            return Err(format!("Win32 file dialog error: 0x{err:X}"));
        }
        return Ok(None);
    }

    let len = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
    let path = String::from_utf16_lossy(&buf[..len]);
    if path.trim().is_empty() {
        Ok(None)
    } else {
        Ok(Some(path))
    }
}

pub async fn browse_path(kasir: Kasir) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    #[cfg(windows)]
    {
        let (tx, rx) = tokio::sync::oneshot::channel();
        std::thread::spawn(move || {
            let _ = tx.send(open_file_dialog());
        });
        match rx.await {
            Ok(Ok(Some(path))) => http::json(200, json!({"success": true, "path": path})),
            Ok(Ok(None)) => http::json(
                200,
                json!({"success": true, "cancelled": true, "path": null}),
            ),
            Ok(Err(e)) => http::err(500, e),
            Err(e) => http::err(500, format!("Gagal membuka file picker: {e}")),
        }
    }
    #[cfg(not(windows))]
    {
        http::err(501, "File picker native hanya didukung di Windows")
    }
}
