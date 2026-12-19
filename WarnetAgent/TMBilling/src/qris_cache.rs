use gpui_kit::{Image, ImageFormat};
use std::sync::{Arc, Mutex};

// QRIS terakhir per URL sumber. Hanya di RAM: restart = kosong (tanpa cache disk).
static LAST_GOOD: Mutex<Option<(String, Vec<u8>)>> = Mutex::new(None);
/// Gambar hasil decode terakhir; decode ulang hanya saat byte berubah.
type DecodedEntry = (String, Vec<u8>, Arc<QrisGambar>);
static DECODED: Mutex<Option<DecodedEntry>> = Mutex::new(None);

/// Gambar QRIS beserta dimensi aslinya untuk menghitung ukuran contain.
pub struct QrisGambar {
    pub image: Arc<Image>,
    pub lebar: u32,
    pub tinggi: u32,
}

pub fn remember(url: &str, bytes: &[u8]) {
    if let Ok(mut slot) = LAST_GOOD.lock() {
        *slot = Some((url.to_string(), bytes.to_vec()));
    }
}

/// Hanya mengembalikan byte lama bila URL sumbernya identik, supaya QRIS lama
/// tidak tampil saat admin sudah mengganti gambar.
pub fn last_for(url: &str) -> Option<Vec<u8>> {
    let slot = LAST_GOOD.lock().ok()?;
    slot.as_ref()
        .filter(|(saved, _)| saved == url)
        .map(|(_, bytes)| bytes.clone())
}

fn png_dimensi(bytes: &[u8]) -> Option<(u32, u32)> {
    const SIG: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
    if bytes.len() < 24 || !bytes.starts_with(&SIG) || &bytes[12..16] != b"IHDR" {
        return None;
    }
    let lebar = u32::from_be_bytes(bytes[16..20].try_into().ok()?);
    let tinggi = u32::from_be_bytes(bytes[20..24].try_into().ok()?);
    (lebar > 0 && tinggi > 0).then_some((lebar, tinggi))
}

fn jpeg_dimensi(bytes: &[u8]) -> Option<(u32, u32)> {
    if bytes.len() < 4 || bytes[0] != 0xFF || bytes[1] != 0xD8 {
        return None;
    }
    let mut i = 2;
    while i + 1 < bytes.len() {
        if bytes[i] != 0xFF {
            i += 1;
            continue;
        }
        while i < bytes.len() && bytes[i] == 0xFF {
            i += 1;
        }
        if i >= bytes.len() {
            break;
        }
        let marker = bytes[i];
        i += 1;
        if marker == 0x00 || marker == 0x01 || (0xD0..=0xD9).contains(&marker) {
            continue;
        }
        if i + 2 > bytes.len() {
            break;
        }
        let len = u16::from_be_bytes([bytes[i], bytes[i + 1]]) as usize;
        if len < 2 || i + len > bytes.len() {
            break;
        }
        let sof = matches!(
            marker,
            0xC0..=0xC3 | 0xC5..=0xC7 | 0xC9..=0xCB | 0xCD..=0xCF
        );
        if sof {
            if len < 7 {
                return None;
            }
            let tinggi = u16::from_be_bytes([bytes[i + 3], bytes[i + 4]]) as u32;
            let lebar = u16::from_be_bytes([bytes[i + 5], bytes[i + 6]]) as u32;
            return (lebar > 0 && tinggi > 0).then_some((lebar, tinggi));
        }
        i += len;
    }
    None
}

/// Dimensi asli dari header PNG/JPEG; format lain jatuh ke 1:1 di pemanggil.
pub fn dimensi(bytes: &[u8]) -> Option<(u32, u32)> {
    png_dimensi(bytes).or_else(|| jpeg_dimensi(bytes))
}

/// Ukuran gambar contain di dalam kotak `size x size` tanpa mengubah rasio.
pub fn ukuran_contain(lebar: u32, tinggi: u32, size: f32) -> (f32, f32) {
    let l = lebar.max(1) as f32;
    let t = tinggi.max(1) as f32;
    if l >= t {
        (size, (size * t / l).max(1.0))
    } else {
        ((size * l / t).max(1.0), size)
    }
}

/// Arc yang sama dipakai ulang selama sumber dan byte identik, jadi state tidak
/// mengganti gambar (dan tidak memicu render ulang) tiap refresh config.
pub fn decoded(url: &str, format: ImageFormat, bytes: &[u8]) -> Arc<QrisGambar> {
    if let Ok(slot) = DECODED.lock() {
        if let Some((saved_url, saved, gambar)) = slot.as_ref() {
            if saved_url == url && saved.as_slice() == bytes {
                return gambar.clone();
            }
        }
    }
    let (lebar, tinggi) = dimensi(bytes).unwrap_or((1, 1));
    let gambar = Arc::new(QrisGambar {
        image: Arc::new(Image::from_bytes(format, bytes.to_vec())),
        lebar,
        tinggi,
    });
    if let Ok(mut slot) = DECODED.lock() {
        *slot = Some((url.to_string(), bytes.to_vec(), gambar.clone()));
    }
    gambar
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reuse_only_for_same_url() {
        remember("u1", b"AAA");
        assert_eq!(last_for("u1"), Some(b"AAA".to_vec()));
        assert!(last_for("u2").is_none());

        remember("u1", b"BBB");
        assert_eq!(last_for("u1"), Some(b"BBB".to_vec()));
    }

    #[test]
    fn baca_dimensi_png_dan_jpeg() {
        let mut png = vec![0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
        png.extend_from_slice(&[0, 0, 0, 13, b'I', b'H', b'D', b'R']);
        png.extend_from_slice(&568u32.to_be_bytes());
        png.extend_from_slice(&800u32.to_be_bytes());
        assert_eq!(dimensi(&png), Some((568, 800)));

        let mut jpeg = vec![0xFF, 0xD8, 0xFF, 0xC0, 0x00, 0x11, 0x08];
        jpeg.extend_from_slice(&800u16.to_be_bytes());
        jpeg.extend_from_slice(&568u16.to_be_bytes());
        jpeg.resize(21, 0);
        assert_eq!(dimensi(&jpeg), Some((568, 800)));
    }

    #[test]
    fn ukuran_contain_mempertahankan_rasio() {
        let (w, h) = ukuran_contain(568, 800, 200.0);
        assert!((w - 142.0).abs() < 0.01 && (h - 200.0).abs() < 0.01);
        let (w, h) = ukuran_contain(800, 568, 200.0);
        assert!((w - 200.0).abs() < 0.01 && (h - 142.0).abs() < 0.01);
    }
}
