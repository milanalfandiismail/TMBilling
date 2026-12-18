use std::ptr::null_mut;

use winapi::shared::minwindef::{LPARAM, LRESULT, UINT, WPARAM};
use winapi::shared::windef::{HMENU, HWND};
use winapi::um::winuser::*;

use crate::crypto::sha256_hex;
use crate::tokens::{fetch_uninstall_token_from_api, load_emergency_token_offline};
use crate::uninstall::execute_uninstall;
use crate::util::to_wstring;

// ID kontrol GUI
const ID_EDIT_PASSWORD: i32 = 101;
const ID_BTN_OK: i32 = 102;
const ID_BTN_CANCEL: i32 = 103;

static mut H_EDIT_PASSWORD: HWND = null_mut();

// Prosedur jendela Win32 GUI
pub(crate) unsafe extern "system" fn window_proc(
    hwnd: HWND,
    msg: UINT,
    wparam: WPARAM,
    lparam: LPARAM,
) -> LRESULT {
    match msg {
        WM_CREATE => {
            // Judul Input
            CreateWindowExW(
                0,
                to_wstring("STATIC").as_ptr(),
                to_wstring("Masukkan Password Admin Warnet:").as_ptr(),
                WS_CHILD | WS_VISIBLE,
                20,
                15,
                300,
                20,
                hwnd,
                null_mut(),
                null_mut(),
                null_mut(),
            );

            // Kolom Input Password
            H_EDIT_PASSWORD = CreateWindowExW(
                WS_EX_CLIENTEDGE,
                to_wstring("EDIT").as_ptr(),
                to_wstring("").as_ptr(),
                WS_CHILD | WS_VISIBLE | WS_BORDER | ES_PASSWORD | ES_AUTOHSCROLL,
                20,
                40,
                300,
                25,
                hwnd,
                ID_EDIT_PASSWORD as HMENU,
                null_mut(),
                null_mut(),
            );

            // Tombol OK
            CreateWindowExW(
                0,
                to_wstring("BUTTON").as_ptr(),
                to_wstring("OK").as_ptr(),
                WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                140,
                80,
                80,
                28,
                hwnd,
                ID_BTN_OK as HMENU,
                null_mut(),
                null_mut(),
            );

            // Tombol Batal
            CreateWindowExW(
                0,
                to_wstring("BUTTON").as_ptr(),
                to_wstring("Batal").as_ptr(),
                WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                240,
                80,
                80,
                28,
                hwnd,
                ID_BTN_CANCEL as HMENU,
                null_mut(),
                null_mut(),
            );
            0
        }
        WM_COMMAND => {
            let control_id = wparam as i32 & 0xFFFF;
            if control_id == ID_BTN_OK {
                let mut buffer = [0u16; 256];
                let len = GetWindowTextW(H_EDIT_PASSWORD, buffer.as_mut_ptr(), 256);
                if len > 0 {
                    let entered_password = String::from_utf16_lossy(&buffer[..len as usize]);
                    let clean_entered = entered_password.trim();

                    // Validasi online langsung ke Flask API Server Kasir
                    match fetch_uninstall_token_from_api() {
                        Ok(api_token) => {
                            if clean_entered == api_token {
                                // Sembunyikan window saat proses uninstall berjalan
                                ShowWindow(hwnd, SW_HIDE);
                                execute_uninstall(clean_entered);
                                PostQuitMessage(0);
                            } else {
                                // Token API tidak cocok, coba fallback ke EmergencyToken offline
                                let clean_entered_hash = sha256_hex(clean_entered);
                                let offline_token = load_emergency_token_offline();
                                if clean_entered_hash.eq_ignore_ascii_case(&offline_token) {
                                    MessageBoxW(
                                        hwnd,
                                        to_wstring("Token dari server tidak cocok. Menggunakan mode verifikasi Luring (Offline) dengan Token Darurat!").as_ptr(),
                                        to_wstring("Mode Luring Aktif").as_ptr(),
                                        MB_OK | MB_ICONINFORMATION
                                    );
                                    ShowWindow(hwnd, SW_HIDE);
                                    execute_uninstall(clean_entered);
                                    PostQuitMessage(0);
                                } else {
                                    MessageBoxW(
                                        hwnd,
                                        to_wstring("Password admin salah! Akses ditolak.").as_ptr(),
                                        to_wstring("Error").as_ptr(),
                                        MB_OK | MB_ICONERROR,
                                    );
                                }
                            }
                        }
                        Err(err_msg) => {
                            // Coba validasi luring (offline) memakai EmergencyToken dari Registry/config.ini
                            let clean_entered_hash = sha256_hex(clean_entered);
                            let offline_token = load_emergency_token_offline();
                            if clean_entered_hash.eq_ignore_ascii_case(&offline_token) {
                                MessageBoxW(
                                    hwnd,
                                    to_wstring("Gagal terhubung ke server. Menggunakan mode verifikasi Luring (Offline) dengan Token Darurat!").as_ptr(),
                                    to_wstring("Mode Luring Aktif").as_ptr(),
                                    MB_OK | MB_ICONINFORMATION
                                );
                                ShowWindow(hwnd, SW_HIDE);
                                execute_uninstall(clean_entered);
                                PostQuitMessage(0);
                            } else {
                                MessageBoxW(
                                    hwnd,
                                    to_wstring(&format!("Koneksi server gagal, dan Token Darurat luring salah!\n\nDetail koneksi: {}", err_msg)).as_ptr(),
                                    to_wstring("Akses Ditolak").as_ptr(),
                                    MB_OK | MB_ICONERROR
                                );
                            }
                        }
                    }
                } else {
                    MessageBoxW(
                        hwnd,
                        to_wstring("Password tidak boleh kosong!").as_ptr(),
                        to_wstring("Peringatan").as_ptr(),
                        MB_OK | MB_ICONWARNING,
                    );
                }
            } else if control_id == ID_BTN_CANCEL {
                PostQuitMessage(0);
            }
            0
        }
        WM_DESTROY => {
            PostQuitMessage(0);
            0
        }
        _ => DefWindowProcW(hwnd, msg, wparam, lparam),
    }
}
