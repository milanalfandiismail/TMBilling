use super::*;

pub(super) fn obfuscate_vnc_password(password: &str) -> Vec<u8> {
    // DES Key standar TightVNC / WinVNC pada Registry Windows
    let des_key: [u8; 8] = [0xe8, 0x4a, 0xd6, 0x60, 0xc4, 0x72, 0x1a, 0xe0];

    // Password di-pad dengan null byte hingga 8 karakter
    let mut pass_bytes = [0u8; 8];
    let input_bytes = password.as_bytes();
    let len = std::cmp::min(input_bytes.len(), 8);
    pass_bytes[..len].copy_from_slice(&input_bytes[..len]);

    let key = GenericArray::from(des_key);
    let cipher = Des::new(&key);
    let mut block = GenericArray::from(pass_bytes);
    cipher.encrypt_block(&mut block);

    block.to_vec()
}

pub(super) fn log_debug(msg: &str) {
    use std::fs::OpenOptions;
    use std::io::Write;
    use std::time::SystemTime;

    let now_str = match SystemTime::now().duration_since(SystemTime::UNIX_EPOCH) {
        Ok(d) => {
            let secs = d.as_secs();
            let hours = (secs / 3600) % 24;
            let mins = (secs / 60) % 60;
            let s = secs % 60;
            format!("{:02}:{:02}:{:02}", hours, mins, s)
        }
        Err(_) => "00:00:00".to_string(),
    };

    let log_line = format!("[{}] {}\n", now_str, msg);

    // 1. Prioritaskan folder exe saat ini agar portable
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        let local_path = exe_dir.join("agent_debug.log");
        if let Ok(mut file) = OpenOptions::new().create(true).write(true).append(true).open(&local_path) {
            let _ = file.write_all(log_line.as_bytes());
            return;
        }
    }

    // 2. Fallback ke C:\TMBilling\agent_debug.log
    let primary_path = std::path::PathBuf::from(r"C:\TMBilling\agent_debug.log");
    if let Ok(mut file) = OpenOptions::new().create(true).write(true).append(true).open(&primary_path) {
        let _ = file.write_all(log_line.as_bytes());
        return;
    }

    // 3. Fallback ke folder Temp pengguna
    let mut temp_path = std::env::temp_dir();
    temp_path.push("tmb_agent_debug.log");
    if let Ok(mut file) = OpenOptions::new().create(true).write(true).append(true).open(&temp_path) {
        let _ = file.write_all(log_line.as_bytes());
    }
}


pub(super) fn write_vnc_password_to_registry(password: &str) -> Result<(), std::io::Error> {
    let encrypted = obfuscate_vnc_password(password);
    log_debug(&format!("Menulis VNC Password ('{}') ke Registry (Bytes: {:02X?})", password, encrypted));

    let targets = [
        (HKEY_CURRENT_USER, r"Software\TightVNC\Server", "HKCU\\Software\\TightVNC\\Server"),
        (HKEY_LOCAL_MACHINE, r"Software\TightVNC\Server", "HKLM\\Software\\TightVNC\\Server"),
        (HKEY_LOCAL_MACHINE, r"Software\WOW6432Node\TightVNC\Server", "HKLM\\Software\\WOW6432Node\\TightVNC\\Server"),
        (HKEY_CURRENT_USER, r"Software\ORL\WinVNC3", "HKCU\\Software\\ORL\\WinVNC3"),
        (HKEY_LOCAL_MACHINE, r"Software\ORL\WinVNC3", "HKLM\\Software\\ORL\\WinVNC3"),
        (HKEY_LOCAL_MACHINE, r"Software\ORL\WinVNC3\Default", "HKLM\\Software\\ORL\\WinVNC3\\Default"),
    ];

    for (hive, path, name) in &targets {
        let root = RegKey::predef(*hive);
        match root.create_subkey(path) {
            Ok(subkey) => {
                let reg_val = winreg::RegValue {
                    vtype: winreg::enums::REG_BINARY,
                    bytes: encrypted.clone(),
                };
                let _ = subkey.set_raw_value("Password", &reg_val);
                let _ = subkey.set_raw_value("ControlPassword", &reg_val);
                let _ = subkey.delete_value("PasswordViewOnly");
                let _ = subkey.set_value("UseVncAuthentication", &1u32);
                let _ = subkey.set_value("UseControlAuthentication", &0u32);
                let _ = subkey.set_value("RfbPort", &5900u32);
                let _ = subkey.set_value("AcceptRfbConnections", &1u32);
                let _ = subkey.set_value("AllowLoopback", &1u32);
                let _ = subkey.set_value("LoopbackOnly", &0u32);
                let _ = subkey.set_value("AlwaysShared", &1u32);
                let _ = subkey.set_value("NeverShared", &0u32);
                let _ = subkey.set_value("DisconnectAction", &0u32);
                let _ = subkey.set_value("AcceptHttpConnections", &0u32);
                log_debug(&format!("Sukses menulis konfigurasi VNC ke registry {}", name));
            }
            Err(e) => {
                log_debug(&format!("Lewati/gagal menulis registry {}: {:?}", name, e));
            }
        }
    }

    Ok(())
}

pub(super) fn find_tvnserver_path() -> Option<std::path::PathBuf> {
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        let local_tightvnc = exe_dir.join("TightVNC").join("tvnserver.exe");
        if local_tightvnc.exists() {
            return Some(local_tightvnc);
        }
        let same_dir = exe_dir.join("tvnserver.exe");
        if same_dir.exists() {
            return Some(same_dir);
        }
    }

    let candidates = [
        std::path::PathBuf::from(r"C:\TMBilling\TightVNC\tvnserver.exe"),
        std::path::PathBuf::from(r"C:\TMBilling\tvnserver.exe"),
        std::path::PathBuf::from(r"C:\Program Files\TightVNC\tvnserver.exe"),
        std::path::PathBuf::from(r"C:\Program Files (x86)\TightVNC\tvnserver.exe"),
    ];

    for candidate in &candidates {
        if candidate.exists() {
            return Some(candidate.clone());
        }
    }
    None
}

/// True bila baris netstat menunjukkan koneksi ESTABLISHED dari luar loopback pada port tertentu.
pub(super) fn is_established_for_port(line: &str, port: u16) -> bool {
    let parts: Vec<&str> = line.split_whitespace().collect();
    if parts.len() < 4 {
        return false;
    }
    let suffix = format!(":{}", port);
    if !parts[1].ends_with(&suffix) || parts[3].to_uppercase() != "ESTABLISHED" {
        return false;
    }
    let remote_addr = parts[2];
    !remote_addr.starts_with("127.0.0.1") && !remote_addr.starts_with("[::1]")
}

/// PID pemilik socket LISTENING pada port tertentu dari output netstat.
pub(super) fn listening_pid_from_netstat(output: &str, port: u16) -> Option<String> {
    let suffix = format!(":{}", port);
    for line in output.lines() {
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() < 5 || !parts[1].ends_with(&suffix) {
            continue;
        }
        let state = parts[3].to_uppercase();
        if state == "LISTENING" || state == "LISTEN" {
            return Some(parts[parts.len() - 1].to_string());
        }
    }
    None
}

pub(super) fn has_active_vnc_connections(port: u16) -> bool {
    use std::process::Command;
    if let Ok(output) = Command::new("cmd")
        .args(&["/c", &format!("netstat -ano | findstr :{}", port)])
        .creation_flags(0x08000000) // CREATE_NO_WINDOW
        .output()
    {
        if output.status.success() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            return stdout.lines().any(|line| is_established_for_port(line, port));
        }
    }
    false
}

pub(super) fn is_port_open_local(port: u16) -> bool {
    use std::net::{SocketAddr, TcpStream};
    use std::time::Duration;
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&addr, Duration::from_millis(500)).is_ok()
}

pub(super) fn get_process_listening_on_port(port: u16) -> Option<String> {
    use std::process::Command;
    let output = Command::new("cmd")
        .args(&["/c", &format!("netstat -ano | findstr :{}", port)])
        .creation_flags(0x08000000) // CREATE_NO_WINDOW
        .output()
        .ok()?;
    
    if output.status.success() {
        let stdout = String::from_utf8_lossy(&output.stdout);
        let pid = listening_pid_from_netstat(&stdout, port)?;
        let task_output = Command::new("tasklist")
            .args(&["/FI", &format!("PID eq {}", pid), "/NH"])
            .creation_flags(0x08000000)
            .output()
            .ok()?;
        if task_output.status.success() {
            let task_stdout = String::from_utf8_lossy(&task_output.stdout);
            if let Some(first_line) = task_stdout.lines().next() {
                let task_parts: Vec<&str> = first_line.split_whitespace().collect();
                if !task_parts.is_empty() {
                    return Some(format!("{} (PID: {})", task_parts[0], pid));
                }
            }
        }
        return Some(format!("PID {}", pid));
    }
    None
}

pub(super) fn start_tightvnc_portable(password: &str) -> bool {
    log_debug("Menjalankan start_tightvnc_portable...");
    log_debug(&format!("Proses awal yang menggunakan port 5900: {:?}", get_process_listening_on_port(5900)));
    
    // Selalu pastikan tvnserver.exe lama dihentikan agar port 5900 bebas & password baru dimuat!
    stop_tightvnc_portable();
    thread::sleep(Duration::from_millis(500));
    log_debug(&format!("Proses setelah pembersihan port 5900: {:?}", get_process_listening_on_port(5900)));
    
    let _ = write_vnc_password_to_registry(password);
    if let Some(tvn_path) = find_tvnserver_path() {
        log_debug(&format!("Ditemukan tvnserver.exe di path: {:?}", tvn_path));
        let mut tvn_dir = tvn_path.clone();
        tvn_dir.pop();
        let spawn_res = Command::new(&tvn_path)
            .arg("-run")
            .current_dir(&tvn_dir)
            .creation_flags(0x00000008) // DETACHED_PROCESS
            .spawn();
        
        match spawn_res {
            Ok(_) => log_debug("Berhasil men-spawn tvnserver.exe -run"),
            Err(e) => log_debug(&format!("Gagal men-spawn tvnserver.exe: {:?}", e)),
        }

        for i in 1..=12 {
            thread::sleep(Duration::from_millis(500));
            let open = is_port_open_local(5900);
            log_debug(&format!("Percobaan ke-{}, port 5900 terbuka? {}", i, open));
            if open {
                log_debug(&format!("Proses yang menduduki port 5900 saat ini: {:?}", get_process_listening_on_port(5900)));
                if let Ok(mut active) = VNC_ACTIVE.lock() {
                    *active = true;
                }
                if let Ok(mut last_active) = VNC_LAST_ACTIVE.lock() {
                    *last_active = Instant::now();
                }
                return true;
            }
        }
    } else {
        log_debug("tvnserver.exe tidak ditemukan oleh find_tvnserver_path!");
    }
    log_debug("Gagal mengaktifkan VNC: port 5900 tidak kunjung terbuka.");
    false
}

pub(super) fn stop_tightvnc_portable() {
    log_debug("Menjalankan stop_tightvnc_portable...");
    
    // 1. Coba hentikan semua kemungkinan Windows Service VNC
    for svc in &["tvnserver", "winvnc", "uvnc_service", "vncserver"] {
        let _ = Command::new("net")
            .args(&["stop", svc])
            .creation_flags(0x08000000) // CREATE_NO_WINDOW
            .output();
    }

    // 2. Kill paksa semua sisa proses VNC
    for proc in &["tvnserver.exe", "winvnc.exe", "vncserver.exe", "tvncontrol.exe"] {
        let _ = Command::new("taskkill")
            .args(&["/F", "/IM", proc])
            .creation_flags(0x08000000) // CREATE_NO_WINDOW
            .output();
    }

    // 3. Bersihkan registry secara simetris di semua target
    let targets = [
        (HKEY_CURRENT_USER, r"Software\TightVNC\Server", "HKCU\\Software\\TightVNC\\Server"),
        (HKEY_LOCAL_MACHINE, r"Software\TightVNC\Server", "HKLM\\Software\\TightVNC\\Server"),
        (HKEY_LOCAL_MACHINE, r"Software\WOW6432Node\TightVNC\Server", "HKLM\\Software\\WOW6432Node\\TightVNC\\Server"),
        (HKEY_CURRENT_USER, r"Software\ORL\WinVNC3", "HKCU\\Software\\ORL\\WinVNC3"),
        (HKEY_LOCAL_MACHINE, r"Software\ORL\WinVNC3", "HKLM\\Software\\ORL\\WinVNC3"),
        (HKEY_LOCAL_MACHINE, r"Software\ORL\WinVNC3\Default", "HKLM\\Software\\ORL\\WinVNC3\\Default"),
    ];

    let values_to_delete = [
        "Password",
        "ControlPassword",
        "PasswordViewOnly",
        "UseVncAuthentication",
        "UseControlAuthentication",
        "RfbPort",
        "AcceptRfbConnections",
        "AllowLoopback",
        "LoopbackOnly",
        "AlwaysShared",
        "NeverShared",
        "DisconnectAction",
        "AcceptHttpConnections",
    ];

    for (hive, path, name) in &targets {
        let root = RegKey::predef(*hive);
        if let Ok(subkey) = root.open_subkey_with_flags(path, KEY_WRITE) {
            let mut deleted_count = 0;
            for val in &values_to_delete {
                if subkey.delete_value(val).is_ok() {
                    deleted_count += 1;
                }
            }
            log_debug(&format!("Sukses membersihkan {} registry value dari {}", deleted_count, name));
        } else {
            log_debug(&format!("Registry path tidak ditemukan/tidak dapat dibuka untuk pembersihan: {}", name));
        }
    }
}

#[derive(serde::Deserialize)]
pub(super) struct TelemetryResponse {
    #[serde(default)]
    pub(super) polling_interval: Option<u64>,
}

