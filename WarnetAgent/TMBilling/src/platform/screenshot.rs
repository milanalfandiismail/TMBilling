use std::sync::atomic::{AtomicBool, Ordering};

use crate::api::client::ApiClient;

static CAPTURE_ACTIVE: AtomicBool = AtomicBool::new(false);

struct CaptureGuard;

impl Drop for CaptureGuard {
    fn drop(&mut self) {
        CAPTURE_ACTIVE.store(false, Ordering::Release);
    }
}

fn try_begin_capture() -> Option<CaptureGuard> {
    CAPTURE_ACTIVE
        .compare_exchange(false, true, Ordering::AcqRel, Ordering::Acquire)
        .ok()
        .map(|_| CaptureGuard)
}

fn capture_gdi() -> Result<Vec<u8>, String> {
    let screens = screenshots::Screen::all().map_err(|e| format!("Gagal deteksi layar: {e}"))?;
    let screen = screens
        .first()
        .ok_or_else(|| "Layar tidak ditemukan".to_string())?;
    let image = screen
        .capture()
        .map_err(|e| format!("Gagal capture layar: {e}"))?;

    let mut buffer = std::io::Cursor::new(Vec::new());
    image
        .write_to(&mut buffer, screenshots::image::ImageOutputFormat::Png)
        .map_err(|e| format!("Gagal convert PNG: {e}"))?;
    Ok(buffer.into_inner())
}

fn capture_png_blocking() -> Result<Vec<u8>, String> {
    #[cfg(target_os = "windows")]
    {
        match crate::platform::screenshot_dxgi::capture_primary_png() {
            Ok(png) => return Ok(png),
            Err(err) => eprintln!("[screenshot] dxgi gagal: {err}; fallback gdi"),
        }
    }
    capture_gdi()
}

/// Capture, encode to PNG, upload. Nothing is written to disk.
pub async fn take_and_upload(client: &ApiClient, ip: &str) -> Result<(), String> {
    let _guard = match try_begin_capture() {
        Some(guard) => guard,
        None => return Ok(()),
    };
    let png = tokio::task::spawn_blocking(capture_png_blocking)
        .await
        .map_err(|e| format!("Task capture gagal: {e}"))?
        .map_err(|e| e)?;
    client
        .upload_screenshot(ip, png)
        .await
        .map_err(|e| e.to_string())
}
