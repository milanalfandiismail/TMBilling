use std::time::Instant;

use super::{screenshot_frame, screenshot_log};
#[cfg(target_os = "windows")]
use super::{screenshot_dxgi, screenshot_wgc};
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
        .iter()
        .find(|s| s.display_info.is_primary)
        .or_else(|| screens.first())
        .ok_or_else(|| "Layar tidak ditemukan".to_string())?;
    let image = screen
        .capture()
        .map_err(|e| format!("Gagal capture layar: {e}"))?;
    screenshot_frame::ensure_visible_rgba(image.as_raw())
        .map_err(|_| "GDI frame hitam".to_string())?;
    encode_png(image)
}

fn capture_png_blocking() -> Result<Vec<u8>, String> {
    // Desktop penuh monitor utama; tidak pernah menargetkan window/aplikasi.
    #[cfg(target_os = "windows")]
    {
        match screenshot_wgc::capture_primary_monitor_png() {
            Ok(png) => {
                screenshot_log::catat("capture sukses: backend=wgc");
                return Ok(png);
            }
            Err(err) => screenshot_log::catat(&format!("wgc gagal: {err}")),
        }
        match screenshot_dxgi::capture_primary_png() {
            Ok(png) => {
                screenshot_log::catat("capture sukses: backend=dxgi");
                return Ok(png);
            }
            Err(err) => screenshot_log::catat(&format!("dxgi gagal: {err}")),
        }
    }
    match capture_gdi() {
        Ok(png) => {
            screenshot_log::catat("capture sukses: backend=gdi");
            Ok(png)
        }
        Err(err) => {
            screenshot_log::catat(&format!("gdi gagal: {err}"));
            Err(err)
        }
    }
}

/// Capture, encode to PNG, upload. Nothing is written to disk.
pub async fn take_and_upload(client: &ApiClient, ip: &str) -> Result<(), String> {
    let mulai = Instant::now();
    let png = match tokio::task::spawn_blocking(capture_png_blocking).await {
        Ok(Ok(png)) => png,
        Ok(Err(err)) => {
            screenshot_log::catat(&format!("capture gagal: {err}"));
            return Err(err);
        }
        Err(err) => {
            let pesan = format!("Task capture gagal: {err}");
            screenshot_log::catat(&format!("capture gagal: {pesan}"));
            return Err(pesan);
        }
    };
    let bytes = png.len();
    match client.upload_screenshot(ip, png).await {
        Ok(()) => {
            screenshot_log::catat(&format!(
                "upload sukses: {bytes} byte, {} ms",
                mulai.elapsed().as_millis()
            ));
            Ok(())
        }
        Err(err) => {
            let pesan = err.to_string();
            screenshot_log::catat(&format!("upload gagal: {pesan}"));
            Err(pesan)
        }
    }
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
