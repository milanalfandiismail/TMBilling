use std::path::Path;
use std::process::Command;
use std::time::Duration;

const BATAS_STOP: usize = 25;
const BATAS_TASKKILL: usize = 10;
const JEDA_MS: u64 = 200;

pub(super) trait Sistem {
    fn lhm_berjalan(&mut self) -> bool;
    fn jalankan_exe(&mut self, exe: &Path, argumen: &[&str]) -> bool;
    fn jalankan_perintah(&mut self, program: &str, argumen: &[&str]) -> bool;
    fn mulai(&mut self, exe: &Path) -> bool;
    fn jeda(&mut self, durasi: Duration);
}

pub(super) struct SistemNyata;

impl Sistem for SistemNyata {
    fn lhm_berjalan(&mut self) -> bool {
        Command::new("tasklist")
            .args(["/FI", "IMAGENAME eq TMLHMService.exe", "/NH"])
            .output()
            .map(|o| String::from_utf8_lossy(&o.stdout).contains("TMLHMService.exe"))
            .unwrap_or(false)
    }

    fn jalankan_exe(&mut self, exe: &Path, argumen: &[&str]) -> bool {
        Command::new(exe)
            .args(argumen)
            .status()
            .map(|s| s.success())
            .unwrap_or(false)
    }

    fn jalankan_perintah(&mut self, program: &str, argumen: &[&str]) -> bool {
        Command::new(program)
            .args(argumen)
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }

    fn mulai(&mut self, exe: &Path) -> bool {
        Command::new(exe).spawn().is_ok()
    }

    fn jeda(&mut self, durasi: Duration) {
        std::thread::sleep(durasi);
    }
}

/// Hentikan LHM dan unload WinRing0 sebelum berkas driver ditukar.
pub(super) fn hentikan<S: Sistem>(staging: &Path, sistem: &mut S) -> bool {
    if !sistem.lhm_berjalan() {
        return false;
    }
    let exe = staging
        .join("app")
        .join("services")
        .join("server_monitor")
        .join("TMLHMService.exe");
    sistem.jalankan_exe(&exe, &["--stop"]);
    for _ in 0..BATAS_STOP {
        if !sistem.lhm_berjalan() {
            break;
        }
        sistem.jeda(Duration::from_millis(JEDA_MS));
    }
    if sistem.lhm_berjalan() {
        sistem.jalankan_perintah("taskkill", &["/F", "/IM", "TMLHMService.exe"]);
        for _ in 0..BATAS_TASKKILL {
            if !sistem.lhm_berjalan() {
                break;
            }
            sistem.jeda(Duration::from_millis(JEDA_MS));
        }
    }
    sistem.jalankan_perintah("sc", &["stop", "WinRing0_1_2_0"]);
    true
}

/// Nyalakan kembali LHM hanya bila executable monitoring tersedia di root.
pub(super) fn mulai<S: Sistem>(root: &Path, sistem: &mut S) {
    let exe = root
        .join("app")
        .join("services")
        .join("server_monitor")
        .join("TMLHMService.exe");
    if exe.is_file() {
        sistem.mulai(&exe);
    }
}

pub(crate) fn hentikan_lhm(root: &Path) {
    let _ = hentikan(root, &mut SistemNyata);
}
