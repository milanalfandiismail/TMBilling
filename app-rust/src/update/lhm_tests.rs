use super::apply;
use super::lhm::{hentikan, mulai, Sistem};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::Duration;

#[derive(Default)]
pub(super) struct SistemPalsu {
    pub log: Vec<String>,
    pub berjalan: bool,
    pub stop_berhasil: bool,
    pub taskkill_berhasil: bool,
    pub server_path: Option<PathBuf>,
    pub server_saat_mulai: Option<Vec<u8>>,
}

impl SistemPalsu {
    pub(super) fn baru(berjalan: bool, server_path: Option<PathBuf>) -> Self {
        Self {
            berjalan,
            stop_berhasil: true,
            taskkill_berhasil: true,
            server_path,
            ..Self::default()
        }
    }
}

impl Sistem for SistemPalsu {
    fn lhm_berjalan(&mut self) -> bool {
        self.berjalan
    }

    fn jalankan_exe(&mut self, exe: &Path, argumen: &[&str]) -> bool {
        self.log.push(format!("{} {}", exe.display(), argumen.join(" ")));
        if argumen == ["--stop"] && self.stop_berhasil {
            self.berjalan = false;
        }
        true
    }

    fn jalankan_perintah(&mut self, program: &str, argumen: &[&str]) -> bool {
        self.log.push(format!("{} {}", program, argumen.join(" ")));
        if program == "taskkill" && self.taskkill_berhasil {
            self.berjalan = false;
        }
        true
    }

    fn mulai(&mut self, exe: &Path) -> bool {
        self.log.push(format!("mulai {}", exe.display()));
        if let Some(path) = &self.server_path {
            self.server_saat_mulai = std::fs::read(path).ok();
        }
        self.berjalan = true;
        true
    }

    fn jeda(&mut self, _durasi: Duration) {}
}

fn root_unik(tag: &str) -> PathBuf {
    std::env::temp_dir().join(format!(
        "tmb_lhm_{}_{}_{}",
        tag,
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ))
}

fn buat_zip(path: &Path, files: &[(&str, &[u8])]) {
    let file = std::fs::File::create(path).unwrap();
    let mut zip = zip::ZipWriter::new(file);
    let opts = zip::write::SimpleFileOptions::default();
    for (nama, isi) in files {
        zip.start_file(*nama, opts).unwrap();
        zip.write_all(isi).unwrap();
    }
    zip.finish().unwrap();
}

fn siapkan_root(tag: &str) -> (PathBuf, PathBuf) {
    let root = root_unik(tag);
    let dir = root.join("app/services/server_monitor");
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::create_dir_all(root.join("instance")).unwrap();
    std::fs::write(root.join("tmbilling-server.exe"), b"exe-lama").unwrap();
    std::fs::write(dir.join("TMLHMService.exe"), b"monitor-lama").unwrap();
    let zip_path = root.join("instance").join("temp_update.zip");
    buat_zip(
        &zip_path,
        &[
            ("tmbilling-server.exe", b"exe-baru"),
            ("app/services/server_monitor/TMLHMService.exe", b"monitor-baru"),
        ],
    );
    (root, zip_path)
}

#[test]
fn apply_menhentikan_lhm_lewat_stop_lalu_menyalakannya_kembali() {
    let (root, zip_path) = siapkan_root("stop");
    let mut sistem = SistemPalsu::baru(true, Some(root.join("tmbilling-server.exe")));
    apply::apply_dengan(&zip_path, &root, &mut sistem).unwrap();
    let stop = sistem.log.iter().position(|l| l.ends_with("--stop")).unwrap();
    let sc = sistem.log.iter().position(|l| l == "sc stop WinRing0_1_2_0").unwrap();
    let mulai = sistem.log.iter().position(|l| l.starts_with("mulai ")).unwrap();
    assert!(stop < sc && sc < mulai);
    assert_eq!(sistem.server_saat_mulai.as_deref(), Some(&b"exe-baru"[..]));
    assert_eq!(
        std::fs::read(root.join("app/services/server_monitor/TMLHMService.exe")).unwrap(),
        b"monitor-baru"
    );
    assert!(sistem.berjalan);
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn apply_fallback_taskkill_dan_sc_stop_bila_stop_gagal() {
    let (root, zip_path) = siapkan_root("fallback");
    let mut sistem = SistemPalsu::baru(true, None);
    sistem.stop_berhasil = false;
    apply::apply_dengan(&zip_path, &root, &mut sistem).unwrap();
    let stop = sistem.log.iter().position(|l| l.ends_with("--stop")).unwrap();
    let kill = sistem.log.iter().position(|l| l == "taskkill /F /IM TMLHMService.exe").unwrap();
    let sc = sistem.log.iter().position(|l| l == "sc stop WinRing0_1_2_0").unwrap();
    let mulai = sistem.log.iter().position(|l| l.starts_with("mulai ")).unwrap();
    assert!(stop < kill && kill < sc && sc < mulai);
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn apply_tidak_menyentuh_lhm_bila_tidak_berjalan() {
    let (root, zip_path) = siapkan_root("off");
    let mut sistem = SistemPalsu::baru(false, None);
    apply::apply_dengan(&zip_path, &root, &mut sistem).unwrap();
    assert!(sistem.log.is_empty());
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn apply_tidak_menyalakan_ulang_bila_lhm_gagal_dihentikan() {
    let (root, zip_path) = siapkan_root("gagal_stop");
    let mut sistem = SistemPalsu::baru(true, None);
    sistem.stop_berhasil = false;
    sistem.taskkill_berhasil = false;
    apply::apply_dengan(&zip_path, &root, &mut sistem).unwrap();
    assert!(sistem.berjalan);
    assert!(sistem.log.iter().any(|l| l == "taskkill /F /IM TMLHMService.exe"));
    assert!(!sistem.log.iter().any(|l| l.starts_with("mulai ")));
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn hentikan_dan_mulai_langsung() {
    let root = root_unik("direct");
    let dir = root.join("app").join("services").join("server_monitor");
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("TMLHMService.exe"), b"x").unwrap();
    let mut sistem = SistemPalsu::baru(true, None);
    assert!(hentikan(&root, &mut sistem));
    assert_eq!(sistem.log, vec![
        format!("{} --stop", dir.join("TMLHMService.exe").display()),
        "sc stop WinRing0_1_2_0".to_string(),
    ]);
    mulai(&root, &mut sistem);
    assert!(sistem.log.iter().any(|l| l.starts_with("mulai ")));
    std::fs::remove_dir_all(&root).unwrap();
}
