use std::os::windows::process::CommandExt;
use std::path::Path;
use std::process::{Command, Stdio};

const CREATE_NO_WINDOW: u32 = 0x08000000;
const DETACHED_PROCESS: u32 = 0x00000008;

fn has_stop_token(dir: &Path) -> bool {
    Path::new(r"C:\TMBILLING\stop.token").exists() || dir.join("stop.token").exists()
}

fn is_mgctm_running() -> bool {
    Command::new("tasklist")
        .args(["/FI", "IMAGENAME eq MGCTM.exe", "/NH"])
        .creation_flags(CREATE_NO_WINDOW)
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).to_ascii_lowercase().contains("mgctm.exe"))
        .unwrap_or(false)
}

/// Pastikan watchdog `MGCTM.exe` berjalan bila berada di folder yang sama dan tidak ada `stop.token`.
pub fn ensure_running() {
    let Ok(exe) = std::env::current_exe() else { return };
    let Some(dir) = exe.parent() else { return };
    if has_stop_token(dir) {
        return;
    }
    let mgctm = dir.join("MGCTM.exe");
    if !mgctm.exists() || is_mgctm_running() {
        return;
    }
    let _ = Command::new(mgctm)
        .current_dir(dir)
        .creation_flags(CREATE_NO_WINDOW | DETACHED_PROCESS)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn();
}
