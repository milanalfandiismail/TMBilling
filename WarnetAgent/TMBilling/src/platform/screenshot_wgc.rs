use std::time::Duration;

use windows::core::{factory, Interface};
use windows::Graphics::Capture::{
    Direct3D11CaptureFramePool, GraphicsCaptureItem, GraphicsCaptureSession,
};
use windows::Graphics::DirectX::Direct3D11::IDirect3DDevice;
use windows::Graphics::DirectX::DirectXPixelFormat;
use windows::Win32::Foundation::{HMODULE, POINT};
use windows::Win32::Graphics::Direct3D::{
    D3D_DRIVER_TYPE_HARDWARE, D3D_FEATURE_LEVEL, D3D_FEATURE_LEVEL_11_0,
    D3D_FEATURE_LEVEL_11_1,
};
use windows::Win32::Graphics::Direct3D11::{
    D3D11CreateDevice, ID3D11Device, ID3D11DeviceContext,
    D3D11_CREATE_DEVICE_BGRA_SUPPORT, D3D11_SDK_VERSION,
};
use windows::Win32::Graphics::Dxgi::IDXGIDevice;
use windows::Win32::Graphics::Gdi::{MonitorFromPoint, MONITOR_DEFAULTTOPRIMARY};
use windows::Win32::System::WinRT::Direct3D11::CreateDirect3D11DeviceFromDXGIDevice;
use windows::Win32::System::WinRT::Graphics::Capture::IGraphicsCaptureItemInterop;
use windows::Win32::System::WinRT::{RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED};

use super::screenshot_policy::{ComGuard, TOTAL_BUDGET_MS};
use super::screenshot_wgc_frame::{frame_ke_png, pasang_handler, tunggu_frame};

struct WinRtGuard;

impl WinRtGuard {
    fn new() -> Result<Self, String> {
        unsafe { RoInitialize(RO_INIT_MULTITHREADED) }
            .map_err(|e| format!("WGC WinRT: inisialisasi gagal: {e}"))?;
        Ok(Self)
    }
}

impl Drop for WinRtGuard {
    fn drop(&mut self) {
        unsafe { RoUninitialize() };
    }
}

fn buat_device() -> Result<(ID3D11Device, ID3D11DeviceContext, IDirect3DDevice), String> {
    let mut device = None;
    let mut context = None;
    let mut level = D3D_FEATURE_LEVEL::default();
    unsafe {
        D3D11CreateDevice(
            None,
            D3D_DRIVER_TYPE_HARDWARE,
            HMODULE::default(),
            D3D11_CREATE_DEVICE_BGRA_SUPPORT,
            Some(&[D3D_FEATURE_LEVEL_11_1, D3D_FEATURE_LEVEL_11_0]),
            D3D11_SDK_VERSION,
            Some(&mut device),
            Some(&mut level),
            Some(&mut context),
        )
    }
    .map_err(|e| format!("WGC device: D3D11CreateDevice gagal: {e}"))?;
    let device = device.ok_or_else(|| "WGC device: device kosong".to_string())?;
    let context = context.ok_or_else(|| "WGC device: context kosong".to_string())?;
    let dxgi: IDXGIDevice = device
        .cast()
        .map_err(|e| format!("WGC device: cast IDXGIDevice gagal: {e}"))?;
    let inspectable = unsafe { CreateDirect3D11DeviceFromDXGIDevice(&dxgi) }
        .map_err(|e| format!("WGC device: buat IDirect3DDevice gagal: {e}"))?;
    let direct: IDirect3DDevice = inspectable
        .cast()
        .map_err(|e| format!("WGC device: cast IDirect3DDevice gagal: {e}"))?;
    Ok((device, context, direct))
}

fn buat_item() -> Result<GraphicsCaptureItem, String> {
    let monitor = unsafe { MonitorFromPoint(POINT { x: 0, y: 0 }, MONITOR_DEFAULTTOPRIMARY) };
    if monitor.0.is_null() {
        return Err("WGC monitor: monitor utama tidak ditemukan".to_string());
    }
    let interop: IGraphicsCaptureItemInterop =
        factory::<GraphicsCaptureItem, IGraphicsCaptureItemInterop>()
            .map_err(|e| format!("WGC item: factory interop gagal: {e}"))?;
    unsafe { interop.CreateForMonitor(monitor) }
        .map_err(|e| format!("WGC item: CreateForMonitor gagal: {e}"))
}

pub(crate) fn capture_primary_monitor_png() -> Result<Vec<u8>, String> {
    let _com = ComGuard::new().map_err(|e| format!("WGC COM: {e}"))?;
    let _winrt = WinRtGuard::new()?;
    if !GraphicsCaptureSession::IsSupported()
        .map_err(|e| format!("WGC session: cek dukungan gagal: {e}"))?
    {
        return Err("WGC session: tidak didukung".to_string());
    }
    let (device, context, direct_device) = buat_device()?;
    let item = buat_item()?;
    let size = item
        .Size()
        .map_err(|e| format!("WGC pool: ukuran monitor gagal: {e}"))?;
    if size.Width <= 0 || size.Height <= 0 {
        return Err(format!(
            "WGC pool: ukuran monitor tidak valid {}x{}",
            size.Width, size.Height
        ));
    }
    let pool = Direct3D11CaptureFramePool::CreateFreeThreaded(
        &direct_device,
        DirectXPixelFormat::B8G8R8A8UIntNormalized,
        2,
        size,
    )
    .map_err(|e| format!("WGC pool: CreateFreeThreaded gagal: {e}"))?;

    let mut token = None;
    let mut sesi: Option<GraphicsCaptureSession> = None;
    let hasil = (|| -> Result<Vec<u8>, String> {
        let (frame_token, slot) = pasang_handler(&pool)?;
        token = Some(frame_token);
        let session = pool
            .CreateCaptureSession(&item)
            .map_err(|e| format!("WGC session: buat sesi gagal: {e}"))?;
        sesi = Some(session);
        let session = sesi.as_ref().expect("sesi baru saja diisi");
        let _ = session.SetIsCursorCaptureEnabled(true);
        let _ = session.SetIsBorderRequired(false);
        session
            .StartCapture()
            .map_err(|e| format!("WGC session: mulai capture gagal: {e}"))?;
        let frame = tunggu_frame(&slot, Duration::from_millis(TOTAL_BUDGET_MS))?;
        let png = frame_ke_png(&frame, &device, &context);
        let _ = frame.Close();
        png
    })();

    if let Some(session) = sesi {
        let _ = session.Close();
    }
    if let Some(frame_token) = token {
        let _ = pool.RemoveFrameArrived(frame_token);
    }
    let _ = pool.Close();
    hasil
}
