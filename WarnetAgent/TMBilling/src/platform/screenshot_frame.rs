use std::io::Cursor;

use screenshots::image::{DynamicImage, ImageOutputFormat, RgbaImage};

pub fn frame_to_rgba(
    bytes: &[u8],
    width: usize,
    height: usize,
    row_pitch: usize,
) -> Result<Vec<u8>, String> {
    if width == 0 || height == 0 {
        return Err("Dimensi frame harus lebih dari nol".to_string());
    }
    let row_bytes = width
        .checked_mul(4)
        .ok_or_else(|| "Ukuran baris frame terlalu besar".to_string())?;
    if row_pitch < row_bytes {
        return Err(format!(
            "Row pitch {row_pitch} lebih kecil dari lebar baris {row_bytes}"
        ));
    }
    let required = row_pitch
        .checked_mul(height)
        .ok_or_else(|| "Ukuran frame terlalu besar".to_string())?;
    if bytes.len() < required {
        return Err(format!(
            "Buffer frame terlalu kecil: {} < {required}",
            bytes.len()
        ));
    }
    let capacity = width
        .checked_mul(height)
        .and_then(|n| n.checked_mul(4))
        .ok_or_else(|| "Ukuran output frame terlalu besar".to_string())?;
    let mut rgba = Vec::with_capacity(capacity);
    for row in 0..height {
        let row_start = row * row_pitch;
        for col in 0..width {
            let offset = row_start + col * 4;
            rgba.push(bytes[offset + 2]);
            rgba.push(bytes[offset + 1]);
            rgba.push(bytes[offset]);
            rgba.push(255);
        }
    }
    Ok(rgba)
}

/// Menolak frame yang seluruh piksel RGB-nya hitam (mis. hasil DXGI di VMware).
pub fn ensure_visible_rgba(rgba: &[u8]) -> Result<(), String> {
    if rgba.chunks_exact(4).all(|px| px[0] == 0 && px[1] == 0 && px[2] == 0) {
        return Err("Frame DXGI hitam; fallback GDI".to_string());
    }
    Ok(())
}

pub fn encode_png_rgba(width: u32, height: u32, rgba: Vec<u8>) -> Result<Vec<u8>, String> {
    if width == 0 || height == 0 {
        return Err("Dimensi gambar harus lebih dari nol".to_string());
    }
    let expected = (width as usize)
        .checked_mul(height as usize)
        .and_then(|n| n.checked_mul(4))
        .ok_or_else(|| "Ukuran gambar terlalu besar".to_string())?;
    if rgba.len() != expected {
        return Err(format!(
            "Ukuran RGBA tidak sesuai: {} != {expected}",
            rgba.len()
        ));
    }
    let image = RgbaImage::from_raw(width, height, rgba)
        .ok_or_else(|| "Gagal membuat gambar RGBA".to_string())?;
    let mut cursor = Cursor::new(Vec::new());
    DynamicImage::ImageRgba8(image)
        .write_to(&mut cursor, ImageOutputFormat::Png)
        .map_err(|e| format!("Gagal encode PNG: {e}"))?;
    Ok(cursor.into_inner())
}
