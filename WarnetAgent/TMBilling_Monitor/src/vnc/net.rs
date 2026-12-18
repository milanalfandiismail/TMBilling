use super::super::*;

pub(crate) fn find_tvnserver_path() -> Option<std::path::PathBuf> {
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
pub(crate) fn is_established_for_port(line: &str, port: u16) -> bool {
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
pub(crate) fn listening_pid_from_netstat(output: &str, port: u16) -> Option<String> {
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

pub(crate) fn has_active_vnc_connections(port: u16) -> bool {
    use std::process::Command;
    if let Ok(output) = Command::new("cmd")
        .args(&["/c", &format!("netstat -ano | findstr :{}", port)])
        .creation_flags(0x08000000) // CREATE_NO_WINDOW
        .output()
    {
        if output.status.success() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            return stdout
                .lines()
                .any(|line| is_established_for_port(line, port));
        }
    }
    false
}

pub(crate) fn is_port_open_local(port: u16) -> bool {
    use std::net::{SocketAddr, TcpStream};
    use std::time::Duration;
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&addr, Duration::from_millis(500)).is_ok()
}

pub(crate) fn get_process_listening_on_port(port: u16) -> Option<String> {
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
