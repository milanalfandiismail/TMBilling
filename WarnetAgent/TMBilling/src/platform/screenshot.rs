use crate::api::client::ApiClient;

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

    let mut buffer = std::io::Cursor::new(Vec::new());
    image
        .write_to(&mut buffer, screenshots::image::ImageOutputFormat::Png)
        .map_err(|e| format!("Gagal convert PNG: {e}"))?;
    Ok(buffer.into_inner())
}

fn capture_png_blocking() -> Result<Vec<u8>, String> {
    // Screenshot selalu desktop penuh monitor utama, bukan per aplikasi/window.
    #[cfg(target_os = "windows")]
    {
        match crate::platform::screenshot_wgc::capture_primary_monitor_png() {
            Ok(png) => return Ok(png),
            Err(err) => eprintln!("[screenshot] wgc gagal: {err}; fallback dxgi"),
        }
        match crate::platform::screenshot_dxgi::capture_primary_png() {
            Ok(png) => return Ok(png),
            Err(err) => eprintln!("[screenshot] dxgi gagal: {err}; fallback gdi"),
        }
    }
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
