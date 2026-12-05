//! Katalog game/aplikasi: `/api/v1/kasir/game`.

use crate::middleware::auth::{admin_only, Kasir};
use crate::repositories::game as game_repo;
use crate::services::game::game_service;
use crate::state::AppState;
use crate::utils::http;
use axum::extract::{Path, Query, Request, State};
use axum::response::Response;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Arc;

type St = State<Arc<AppState>>;

fn pesan(e: String) -> Response {
    http::err(400, e)
}

pub async fn list(
    State(state): St,
    _kasir: Kasir,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    let aktif_only = q.get("include_arsip").map(|v| v != "1").unwrap_or(true);
    let kategori = q.get("category").map(String::as_str);
    let tipe = q.get("tipe").map(String::as_str);
    let search = q
        .get("q")
        .map(String::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty());
    match game_service::get_all(&state, aktif_only, kategori, tipe, search, None, 0).await {
        Ok(rows) => http::json(
            200,
            json!({"success": true, "data": rows.iter().map(|g| g.to_json()).collect::<Vec<_>>()}),
        ),
        Err(e) => http::err(500, e),
    }
}

pub async fn create(State(state): St, kasir: Kasir, req: Request) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let payload = http::payload(req, &state).await;
    let (data, upload) = match payload {
        Ok(v) => v,
        Err(e) => return http::err(400, e),
    };
    match game_service::create(&state, &data, upload.as_ref(), &kasir.user.username).await {
        Ok(game) => {
            let label = if game.tipe() == "aplikasi" {
                "Aplikasi"
            } else {
                "Game"
            };
            http::json(
                201,
                json!({
                    "success": true,
                    "message": format!("{label} '{}' berhasil ditambahkan", game.nama),
                    "data": game.to_json(),
                }),
            )
        }
        Err(e) => pesan(e),
    }
}

pub async fn update(State(state): St, kasir: Kasir, Path(id): Path<i64>, req: Request) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let payload = http::payload(req, &state).await;
    let (data, upload) = match payload {
        Ok(v) => v,
        Err(e) => return http::err(400, e),
    };
    match game_service::update(&state, id, &data, upload.as_ref(), &kasir.user.username).await {
        Ok(game) => {
            let label = if game.tipe() == "aplikasi" {
                "Aplikasi"
            } else {
                "Game"
            };
            http::json(
                200,
                json!({
                    "success": true,
                    "message": format!("{label} '{}' berhasil diperbarui", game.nama),
                    "data": game.to_json(),
                }),
            )
        }
        Err(e) => pesan(e),
    }
}

pub async fn archive(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match game_service::archive(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}

pub async fn restore(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match game_service::restore(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}

pub async fn hapus(
    State(state): St,
    kasir: Kasir,
    Path(id): Path<i64>,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let game = match game_repo::get_by_id(&state.pool, id).await {
        Ok(Some(g)) => g,
        Ok(None) => return http::err(404, "Game tidak ditemukan"),
        Err(e) => return http::err(500, e.to_string()),
    };
    let data = http::parse_json(&body);
    let confirm = data.get("confirm").map(|v| match v {
        Value::String(s) => s.trim().to_lowercase(),
        other => other.to_string().trim().to_lowercase(),
    });
    if confirm.as_deref() != Some(game.nama.to_lowercase().as_str()) {
        return http::err(400, "Ketik nama game untuk konfirmasi hapus permanen");
    }
    match game_service::delete(&state, id, &kasir.user.username).await {
        Ok(message) => http::json(200, json!({"success": true, "message": message})),
        Err(e) => pesan(e),
    }
}

pub async fn kategori_list(State(state): St, _kasir: Kasir) -> Response {
    match game_service::kategori_all(&state).await {
        Ok(rows) => http::json(
            200,
            json!({"success": true, "data": rows.iter().map(|k| k.to_json()).collect::<Vec<_>>()}),
        ),
        Err(e) => http::err(500, e),
    }
}

pub async fn kategori_create(State(state): St, kasir: Kasir, body: axum::body::Bytes) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    let data = http::parse_json(&body);
    match game_service::kategori_create(&state, &data).await {
        Ok(k) => http::json(
            201,
            json!({
                "success": true,
                "message": format!("Kategori '{}' berhasil ditambahkan", k.nama),
                "data": k.to_json(),
            }),
        ),
        Err(e) => pesan(e),
    }
}

pub async fn kategori_hapus(State(state): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = admin_only(&kasir) {
        return res;
    }
    match game_service::kategori_delete(&state, id).await {
        Ok(()) => http::json(
            200,
            json!({"success": true, "message": "Kategori berhasil dihapus"}),
        ),
        Err(e) => pesan(e),
    }
}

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
            let attached = fg_tid != 0 && fg_tid != cur_tid && AttachThreadInput(cur_tid, fg_tid, 1) != 0;
            SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW);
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
    let err = if ok == 0 { unsafe { CommDlgExtendedError() } } else { 0 };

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
            Ok(Ok(None)) => http::json(200, json!({"success": true, "cancelled": true, "path": null})),
            Ok(Err(e)) => http::err(500, e),
            Err(e) => http::err(500, format!("Gagal membuka file picker: {e}")),
        }
    }
    #[cfg(not(windows))]
    {
        http::err(501, "File picker native hanya didukung di Windows")
    }
}
