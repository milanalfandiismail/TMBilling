use super::{CREATE_BREAKAWAY_FROM_JOB, CREATE_NO_WINDOW, DETACHED_PROCESS};
use std::os::windows::process::CommandExt;

fn to_wstring(str: &str) -> Vec<u16> {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    OsStr::new(str)
        .encode_wide()
        .chain(Some(0).into_iter())
        .collect()
}

pub(super) fn check_single_instance() -> bool {
    #[cfg(target_os = "windows")]
    {
        use std::ptr::null_mut;
        use winapi::shared::winerror::ERROR_ALREADY_EXISTS;
        use winapi::um::errhandlingapi::GetLastError;
        use winapi::um::synchapi::CreateMutexW;

        unsafe {
            let mutex_name = to_wstring("Global\\TMBilling_MGCTM_Mutex");
            let mut handle = CreateMutexW(null_mut(), 0, mutex_name.as_ptr());
            if handle == null_mut() {
                let local_name = to_wstring("Local\\TMBilling_MGCTM_Mutex");
                handle = CreateMutexW(null_mut(), 0, local_name.as_ptr());
                if handle == null_mut() {
                    return false;
                }
            }
            if GetLastError() == ERROR_ALREADY_EXISTS {
                return false;
            }
        }
    }
    true
}

// Cek keaktifan proses 100% senyap native RAM Windows tanpa invoke CMD sedikit pun!
pub(super) fn is_process_running_native(name: &str) -> bool {
    use std::ptr::null_mut;
    use winapi::um::handleapi::CloseHandle;
    use winapi::um::tlhelp32::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };

    let mut running = false;
    let name_lower = name.to_lowercase();
    unsafe {
        let snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot != null_mut() {
            let mut entry: PROCESSENTRY32W = std::mem::zeroed();
            entry.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;

            if Process32FirstW(snapshot, &mut entry) != 0 {
                loop {
                    let len = entry
                        .szExeFile
                        .iter()
                        .position(|&c| c == 0)
                        .unwrap_or(entry.szExeFile.len());
                    let exe_name = String::from_utf16_lossy(&entry.szExeFile[..len]);
                    let clean_name = exe_name.trim().to_lowercase();
                    if clean_name == name_lower {
                        running = true;
                        break;
                    }
                    if Process32NextW(snapshot, &mut entry) == 0 {
                        break;
                    }
                }
            }
            CloseHandle(snapshot);
        }
    }
    running
}

pub(super) fn spawn_process(name: &str) {
    let mut path = std::env::current_exe().unwrap_or_default();
    path.set_file_name(name);

    let mut exe_dir = path.clone();
    exe_dir.pop();

    let _ = std::process::Command::new(&path)
        .current_dir(&exe_dir)
        .creation_flags(CREATE_NO_WINDOW | DETACHED_PROCESS | CREATE_BREAKAWAY_FROM_JOB)
        .spawn();
}

pub(super) fn update_sedang_berjalan() -> bool {
    let mut path = std::env::current_exe().unwrap_or_default();
    path.set_file_name("TMBilling.new.exe");
    path.exists()
}
