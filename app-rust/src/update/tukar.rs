use std::io::ErrorKind;
use std::path::Path;
use std::time::{Duration, Instant};

use anyhow::{Context, Result};

use super::tukar_identik::berkas_identik;

const SKIP: [&str; 3] = [".env", "instance", "backups"];
const BATAS_GANTI: Duration = Duration::from_secs(20);
const JEDA_GANTI: Duration = Duration::from_millis(200);

pub(super) fn tukar(staging: &Path, root: &Path) -> Result<()> {
    for entry in std::fs::read_dir(staging)? {
        let entry = entry?;
        let nama = entry.file_name().to_string_lossy().to_string();
        if SKIP.contains(&nama.as_str()) {
            continue;
        }
        let src = entry.path();
        let dst = root.join(&nama);
        if src.is_dir() {
            gabung(&src, &dst)?;
        } else {
            timpa_file(&src, &dst)?;
        }
    }
    Ok(())
}

/// Gabungkan direktori staging ke tujuan tanpa menghapus berkas lama yang tidak ada di paket
/// (misalnya `app/static/uploads`).
fn gabung(src: &Path, dst: &Path) -> Result<()> {
    std::fs::create_dir_all(dst)?;
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let asal = entry.path();
        let tujuan = dst.join(entry.file_name());
        if asal.is_dir() {
            gabung(&asal, &tujuan)?;
        } else {
            timpa_file(&asal, &tujuan)?;
        }
    }
    Ok(())
}

fn timpa_file(src: &Path, dst: &Path) -> Result<()> {
    if let Some(parent) = dst.parent() {
        std::fs::create_dir_all(parent)?;
    }
    ganti_dengan_retry(src, dst)
}

fn ganti_dengan_retry(src: &Path, dst: &Path) -> Result<()> {
    ulangi_io(BATAS_GANTI, JEDA_GANTI, || ganti_sekali(src, dst))
        .with_context(|| format!("gagal mengganti berkas {}", dst.display()))
}

fn ganti_sekali(src: &Path, dst: &Path) -> std::io::Result<()> {
    if dst.exists() && berkas_identik(src, dst) {
        return Ok(());
    }
    if dst.exists() {
        std::fs::remove_file(dst)?;
    }
    std::fs::rename(src, dst)
}

pub(super) fn ulangi_io<T, F>(batas: Duration, jeda: Duration, mut f: F) -> std::io::Result<T>
where
    F: FnMut() -> std::io::Result<T>,
{
    let mulai = Instant::now();
    loop {
        match f() {
            Ok(v) => return Ok(v),
            Err(e) if boleh_ulang(&e) => {
                let sisa = batas.checked_sub(mulai.elapsed()).unwrap_or_default();
                if sisa.is_zero() {
                    return Err(std::io::Error::new(
                        ErrorKind::TimedOut,
                        format!("masih terkunci setelah menunggu {:?}: {e}", batas),
                    ));
                }
                std::thread::sleep(jeda.min(sisa));
            }
            Err(e) => return Err(e),
        }
    }
}

fn boleh_ulang(e: &std::io::Error) -> bool {
    matches!(e.kind(), ErrorKind::PermissionDenied | ErrorKind::WouldBlock)
        || matches!(e.raw_os_error(), Some(5 | 32 | 33))
}

#[cfg(test)]
mod tests {
    use super::tukar;
    use super::ulangi_io;
    use std::fs;
    use std::io::{Error, ErrorKind};
    use std::path::Path;
    use std::time::{Duration, Instant};

    #[test]
    #[allow(clippy::permissions_set_readonly_false)]
    fn tukar_melewati_berkas_identik() {
        let base = std::env::temp_dir().join(format!("tmb-tukar-{}", std::process::id()));
        let _ = fs::remove_dir_all(&base);
        let staging = base.join("staging");
        let root = base.join("root");
        let rel = Path::new("app/services/server_monitor/TMLHMService.sys");
        let src = staging.join(rel);
        let dst = root.join(rel);
        fs::create_dir_all(src.parent().unwrap()).unwrap();
        fs::create_dir_all(dst.parent().unwrap()).unwrap();
        let isi = b"driver-sama";
        fs::write(&src, isi).unwrap();
        fs::write(&dst, isi).unwrap();
        let mut perms = fs::metadata(&dst).unwrap().permissions();
        perms.set_readonly(true);
        fs::set_permissions(&dst, perms).unwrap();
        assert!(tukar(&staging, &root).is_ok());
        assert_eq!(fs::read(&dst).unwrap(), isi);
        let mut perms = fs::metadata(&dst).unwrap().permissions();
        perms.set_readonly(false);
        let _ = fs::set_permissions(&dst, perms);
        let _ = fs::remove_dir_all(&base);
    }

    #[test]
    fn ulangi_io_mengulang_error_terkunci_lalu_berhasil() {
        let mut n = 0;
        let v = ulangi_io(Duration::from_secs(1), Duration::from_millis(1), || {
            n += 1;
            if n < 3 {
                Err(Error::from_raw_os_error(5))
            } else {
                Ok(n)
            }
        })
        .unwrap();
        assert_eq!(v, 3);
    }

    #[test]
    fn ulangi_io_mengenali_error_os_32_dan_33() {
        for kode in [32, 33] {
            let mut n = 0;
            ulangi_io(Duration::from_secs(1), Duration::from_millis(1), || {
                n += 1;
                if n == 1 {
                    Err(Error::from_raw_os_error(kode))
                } else {
                    Ok(())
                }
            })
            .unwrap();
            assert_eq!(n, 2);
        }
    }

    #[test]
    fn ulangi_io_berhenti_pada_batas_waktu() {
        let mulai = Instant::now();
        let e = ulangi_io(Duration::from_millis(30), Duration::from_millis(10), || {
            Err::<(), _>(Error::new(ErrorKind::WouldBlock, "terkunci"))
        })
        .unwrap_err();
        assert_eq!(e.kind(), ErrorKind::TimedOut);
        assert!(mulai.elapsed() < Duration::from_secs(2));
    }

    #[test]
    fn ulangi_io_tidak_mengulang_error_lain() {
        let mut n = 0;
        let e = ulangi_io(Duration::from_secs(1), Duration::from_millis(1), || {
            n += 1;
            Err::<(), _>(Error::new(ErrorKind::NotFound, "hilang"))
        })
        .unwrap_err();
        assert_eq!(e.kind(), ErrorKind::NotFound);
        assert_eq!(n, 1);
    }
}
