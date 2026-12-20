use std::sync::{Arc, Condvar, Mutex};
use std::time::{Duration, Instant};

use windows::core::{IInspectable, Interface};
use windows::Foundation::TypedEventHandler;
use windows::Graphics::Capture::{Direct3D11CaptureFrame, Direct3D11CaptureFramePool};
use windows::Win32::Graphics::Direct3D11::{
    ID3D11Device, ID3D11DeviceContext, ID3D11Texture2D,
};
use windows::Win32::Graphics::Dxgi::Common::DXGI_MODE_ROTATION_IDENTITY;
use windows::Win32::System::WinRT::Direct3D11::IDirect3DDxgiInterfaceAccess;

use super::screenshot_texture;

pub(crate) struct FrameSlot {
    frame: Mutex<Option<Direct3D11CaptureFrame>>,
    tersedia: Condvar,
}

impl FrameSlot {
    fn baru() -> Self {
        Self {
            frame: Mutex::new(None),
            tersedia: Condvar::new(),
        }
    }
}

pub(crate) fn pasang_handler(
    pool: &Direct3D11CaptureFramePool,
) -> Result<(i64, Arc<FrameSlot>), String> {
    let slot = Arc::new(FrameSlot::baru());
    let slot_handler = Arc::clone(&slot);
    let handler = TypedEventHandler::<Direct3D11CaptureFramePool, IInspectable>::new(
        move |pool, _| {
            if let Some(pool) = pool.as_ref() {
                let frame = pool.TryGetNextFrame()?;
                if let Ok(mut guard) = slot_handler.frame.lock() {
                    if guard.is_none() {
                        *guard = Some(frame);
                    }
                    slot_handler.tersedia.notify_all();
                }
            }
            Ok(())
        },
    );
    let token = pool
        .FrameArrived(&handler)
        .map_err(|e| format!("WGC frame: daftar handler gagal: {e}"))?;
    Ok((token, slot))
}

pub(crate) fn tunggu_frame(
    slot: &FrameSlot,
    timeout: Duration,
) -> Result<Direct3D11CaptureFrame, String> {
    let deadline = Instant::now() + timeout;
    let mut guard = slot
        .frame
        .lock()
        .map_err(|e| format!("WGC frame: mutex gagal: {e}"))?;
    loop {
        if let Some(frame) = guard.take() {
            return Ok(frame);
        }
        let now = Instant::now();
        if now >= deadline {
            return Err("WGC timeout: menunggu frame".to_string());
        }
        let sisa = deadline.saturating_duration_since(now);
        let (next, result) = slot
            .tersedia
            .wait_timeout(guard, sisa)
            .map_err(|e| format!("WGC frame: menunggu frame gagal: {e}"))?;
        guard = next;
        if let Some(frame) = guard.take() {
            return Ok(frame);
        }
        if result.timed_out() && Instant::now() >= deadline {
            return Err("WGC timeout: menunggu frame".to_string());
        }
    }
}

pub(crate) fn frame_ke_png(
    frame: &Direct3D11CaptureFrame,
    device: &ID3D11Device,
    context: &ID3D11DeviceContext,
) -> Result<Vec<u8>, String> {
    let surface = frame
        .Surface()
        .map_err(|e| format!("WGC frame: ambil surface gagal: {e}"))?;
    let access: IDirect3DDxgiInterfaceAccess = surface
        .cast()
        .map_err(|e| format!("WGC frame: akses DXGI gagal: {e}"))?;
    let texture: ID3D11Texture2D = unsafe { access.GetInterface() }
        .map_err(|e| format!("WGC frame: ambil texture gagal: {e}"))?;
    screenshot_texture::frame_texture_to_png(
        device,
        context,
        &texture,
        DXGI_MODE_ROTATION_IDENTITY,
    )
}
