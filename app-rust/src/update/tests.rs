use super::apply;
use super::lhm_tests::SistemPalsu;
use std::io::Write;
use std::path::{Path, PathBuf};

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

fn root_unik(tag: &str) -> PathBuf {
    std::env::temp_dir().join(format!(
        "tmb_update_{}_{}_{}",
        tag,
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ))
}

#[test]
fn apply_mempertahankan_uploads_dan_env() {
    let root = root_unik("keep");
    let upload = root.join("app").join("static").join("uploads").join("qris");
    std::fs::create_dir_all(&upload).unwrap();
    std::fs::create_dir_all(root.join("instance")).unwrap();
    std::fs::create_dir_all(root.join("backups")).unwrap();
    std::fs::write(upload.join("a.jpg"), b"gambar-lama").unwrap();
    std::fs::write(root.join(".env"), b"SECRET_KEY=asli\n").unwrap();
    std::fs::write(root.join("instance").join("warnet.db"), b"db-lama").unwrap();
    std::fs::write(root.join("backups").join("b.bak"), b"backup-lama").unwrap();
    std::fs::write(root.join("tmbilling-server.exe"), b"exe-lama").unwrap();

    let zip_path = root.join("instance").join("temp_update.zip");
    buat_zip(
        &zip_path,
        &[
            ("tmbilling-server.exe", b"exe-baru"),
            (
                "app/services/server_monitor/TMLHMService.exe",
                b"monitor-baru",
            ),
            (".env", b"SECRET_KEY=jahat\n"),
            ("instance/warnet.db", b"db-jahat"),
            ("backups/b.bak", b"backup-jahat"),
        ],
    );

    apply::apply_dengan(&zip_path, &root, &mut SistemPalsu::baru(false, None)).unwrap();

    assert_eq!(
        std::fs::read(root.join("tmbilling-server.exe")).unwrap(),
        b"exe-baru"
    );
    assert!(root
        .join("app")
        .join("services")
        .join("server_monitor")
        .join("TMLHMService.exe")
        .exists());
    assert_eq!(std::fs::read(upload.join("a.jpg")).unwrap(), b"gambar-lama");
    assert_eq!(
        std::fs::read(root.join(".env")).unwrap(),
        b"SECRET_KEY=asli\n"
    );
    assert_eq!(
        std::fs::read(root.join("instance").join("warnet.db")).unwrap(),
        b"db-lama"
    );
    assert_eq!(
        std::fs::read(root.join("backups").join("b.bak")).unwrap(),
        b"backup-lama"
    );
    assert!(!root.join("instance").join("staging_update").exists());

    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn apply_sukses_menjalankan_restart_sekali() {
    let root = root_unik("restart_ok");
    std::fs::create_dir_all(root.join("instance")).unwrap();
    let zip_path = root.join("instance").join("temp_update.zip");
    buat_zip(&zip_path, &[("tmbilling-server.exe", b"exe-baru")]);
    let mut jumlah = 0;
    let mut sistem = SistemPalsu::baru(false, None);
    apply::apply_lalu_restart_dengan(&zip_path, &root, &mut sistem, |r| {
        jumlah += 1;
        assert_eq!(r, root.as_path());
        Ok(())
    })
    .unwrap();
    assert_eq!(jumlah, 1);
    assert_eq!(
        std::fs::read(root.join("tmbilling-server.exe")).unwrap(),
        b"exe-baru"
    );
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn apply_gagal_sebagian_tetap_menjalankan_restart() {
    let root = root_unik("restart_gagal");
    std::fs::create_dir_all(root.join("instance")).unwrap();
    std::fs::write(root.join("konflik"), b"berkas").unwrap();
    let zip_path = root.join("instance").join("temp_update.zip");
    buat_zip(
        &zip_path,
        &[
            ("tmbilling-server.exe", b"exe-baru"),
            ("konflik/anak.txt", b"isi"),
        ],
    );
    let mut jumlah = 0;
    let mut sistem = SistemPalsu::baru(false, None);
    let hasil = apply::apply_lalu_restart_dengan(&zip_path, &root, &mut sistem, |_| {
        jumlah += 1;
        Ok(())
    });
    assert!(hasil.is_err());
    assert_eq!(jumlah, 1);
    assert!(!root.join("instance").join("staging_update").exists());
    std::fs::remove_dir_all(&root).unwrap();
}
