use std::fs::File;
use std::io::Read;
use std::path::Path;

const CHUNK: usize = 64 * 1024;

pub(super) fn berkas_identik(src: &Path, dst: &Path) -> bool {
    let (Ok(a), Ok(b)) = (std::fs::metadata(src), std::fs::metadata(dst)) else {
        return false;
    };
    if !a.is_file() || !b.is_file() || a.len() != b.len() {
        return false;
    }
    let (Ok(mut fa), Ok(mut fb)) = (File::open(src), File::open(dst)) else {
        return false;
    };
    let mut ba = vec![0u8; CHUNK];
    let mut bb = vec![0u8; CHUNK];
    loop {
        let Ok(na) = fa.read(&mut ba) else { return false; };
        let Ok(nb) = fb.read(&mut bb) else { return false; };
        if na != nb || ba[..na] != bb[..nb] {
            return false;
        }
        if na == 0 {
            return true;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::berkas_identik;
    use std::fs;
    use std::path::PathBuf;

    fn dir(nama: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("tmb-identik-{}-{nama}", std::process::id()));
        let _ = fs::remove_dir_all(&p);
        fs::create_dir_all(&p).unwrap();
        p
    }

    #[test]
    fn berkas_identik_mengenali_isi_sama_dan_berbeda() {
        let d = dir("isi");
        let a = d.join("a.bin");
        let b = d.join("b.bin");
        fs::write(&a, b"isi-sama").unwrap();
        fs::write(&b, b"isi-sama").unwrap();
        assert!(berkas_identik(&a, &b));
        fs::write(&b, b"isi-beda").unwrap();
        assert!(!berkas_identik(&a, &b));
        fs::write(&b, b"lebih-panjang").unwrap();
        assert!(!berkas_identik(&a, &b));
        assert!(!berkas_identik(&d.join("tidak-ada"), &b));
        let _ = fs::remove_dir_all(&d);
    }
}
