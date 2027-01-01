use super::super::*;

pub(crate) fn acquire_self_lock(lock_path: &str) -> Option<std::fs::File> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::fs::OpenOptionsExt;
        std::fs::OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(false)
            .share_mode(0) // Exclusive Lock
            .open(lock_path)
            .ok()
    }
    #[cfg(not(target_os = "windows"))]
    {
        None
    }
}

pub(crate) fn get_active_window_title() -> String {
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use winapi::um::winuser::{GetForegroundWindow, GetWindowTextLengthW, GetWindowTextW};

    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.is_null() {
            return "Idle / None".to_string();
        }

        let length = GetWindowTextLengthW(hwnd);
        if length == 0 {
            return "Idle / None".to_string();
        }

        let mut buffer: Vec<u16> = vec![0; (length + 1) as usize];
        let copied = GetWindowTextW(hwnd, buffer.as_mut_ptr(), buffer.len() as i32);

        if copied > 0 {
            let os_string = OsString::from_wide(&buffer[..copied as usize]);
            return os_string.to_string_lossy().into_owned();
        }
    }
    "Idle / None".to_string()
}

#[cfg(not(debug_assertions))]
pub(crate) fn lock_executable_file() -> Result<File, std::io::Error> {
    let exe_path = std::env::current_exe()?;
    OpenOptions::new()
        .read(true)
        .share_mode(0x00000001)
        .open(&exe_path)
}

#[cfg(not(debug_assertions))]
pub(crate) static FILE_LOCK: OnceCell<File> = OnceCell::new();

#[cfg(not(debug_assertions))]
pub(crate) fn verify_file_integrity() -> Result<(), String> {
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let hklm_key = hklm.open_subkey("Software\\TMBilling").ok();
    let hkcu_key = hkcu.open_subkey("Software\\TMBilling").ok();
    let expected_hash: String = match hklm_key {
        Some(k) => match k.get_value::<String, _>("Hash_TMMonitor") {
            Ok(val) => val,
            Err(_) => hkcu_key
                .ok_or("Integrity hash not found in registry")?
                .get_value("Hash_TMMonitor")
                .map_err(|_| "Integrity hash not found in registry")?,
        },
        None => hkcu_key
            .ok_or("Registry key not found")?
            .get_value("Hash_TMMonitor")
            .map_err(|_| "Integrity hash not found in registry")?,
    };
    let exe_path = std::env::current_exe().map_err(|e| format!("Cannot get exe path: {}", e))?;
    let mut file = std::fs::File::open(&exe_path)
        .map_err(|e| format!("Cannot open exe for hashing: {}", e))?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; 8192];
    loop {
        let n = std::io::Read::read(&mut file, &mut buffer)
            .map_err(|e| format!("Cannot read exe: {}", e))?;
        if n == 0 {
            break;
        }
        hasher.update(&buffer[..n]);
    }
    let current_hash = format!("{:X}", hasher.finalize());
    if expected_hash.eq_ignore_ascii_case(&current_hash) {
        Ok(())
    } else {
        Err("File integrity check failed - executable may have been modified".to_string())
    }
}
