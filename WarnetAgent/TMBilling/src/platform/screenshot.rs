use crate::api::client::ApiClient;

fn encode_png(image: screenshots::image::RgbaImage) -> Result<Vec<u8>, String> {
    let mut buffer = std::io::Cursor::new(Vec::new());
    image
        .write_to(
            &mut buffer,
            screenshots::image::ImageOutputFormat::Png,
        )
        .map_err(|e| format!("Gagal convert PNG: {e}"))?;
    Ok(buffer.into_inner())
}

fn capture_gdi() -> Result<Vec<u8>, String> {
    let screens = screenshots::Screen::all().map_err(|e| format!("Gagal deteksi layar: {e}"))?;
    let screen = screens
        .first()
        .ok_or_else(|| "Layar tidak ditemukan".to_string())?;
    let image = screen
        .capture()
        .map_err(|e| format!("Gagal capture layar: {e}"))?;
    encode_png(image)
}

fn capture_png_blocking() -> Result<Vec<u8>, String> {
    capture_gdi()
}

/// Capture, encode to PNG, upload. Nothing is written to disk.
pub async fn take_and_upload(client: &ApiClient, ip: &str) -> Result<(), String> {
    let png = tokio::task::spawn_blocking(capture_png_blocking)
        .await
        .map_err(|e| format!("Task capture gagal: {e}"))?
        .map_err(|e| e)?;
    client
        .upload_screenshot(ip, png)
        .await
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use screenshots::image::{load_from_memory, GenericImageView, RgbaImage};

    #[test]
    fn encode_png_menghasilkan_png_dimensi_sama() {
        let image = RgbaImage::from_raw(2, 2, vec![255u8; 16]).unwrap();
        let png = encode_png(image).unwrap();
        assert_eq!(&png[..8], &[137u8, 80, 78, 71, 13, 10, 26, 10][..]);
        let decoded = load_from_memory(&png).unwrap();
        assert_eq!(decoded.dimensions(), (2, 2));
    }
}
