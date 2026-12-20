use std::time::{Duration, Instant};

use windows::core::Interface;
use windows::Win32::Foundation::{HMODULE, S_FALSE, S_OK};
use windows::Win32::Graphics::Direct3D::{
    D3D_DRIVER_TYPE_UNKNOWN, D3D_FEATURE_LEVEL, D3D_FEATURE_LEVEL_10_0, D3D_FEATURE_LEVEL_11_0,
};
use windows::Win32::Graphics::Direct3D11::{
    D3D11CreateDevice, ID3D11Device, ID3D11DeviceContext, ID3D11Texture2D,
    D3D11_CREATE_DEVICE_BGRA_SUPPORT, D3D11_SDK_VERSION,
};
use windows::Win32::Graphics::Dxgi::{
    CreateDXGIFactory1, IDXGIFactory1, IDXGIOutput1, IDXGIOutputDuplication,
    DXGI_ERROR_ACCESS_LOST, DXGI_ERROR_NOT_CURRENTLY_AVAILABLE, DXGI_ERROR_WAIT_TIMEOUT,
    DXGI_OUTDUPL_FRAME_INFO,
};
use windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_MULTITHREADED};

use super::screenshot_texture;

const ACQUIRE_TIMEOUT_MS: u32 = 500;
const RETRY_DELAY_MS: u64 = 100;
const MAX_ATTEMPTS: usize = 3;

enum CaptureError {
    Retry(String),
    Fatal(String),
}

struct ComGuard {
    owned: bool,
}

impl ComGuard {
    fn new() -> Result<Self, String> {
        let hr = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) };
        if hr == S_OK {
            Ok(Self { owned: true })
        } else if hr == S_FALSE {
            Ok(Self { owned: false })
        } else {
            Err(format!("Gagal inisialisasi COM: {hr:?}"))
        }
    }
}

impl Drop for ComGuard {
    fn drop(&mut self) {
        if self.owned {
            unsafe { CoUninitialize() };
        }
    }
}

struct FrameGuard<'a> {
    duplication: &'a IDXGIOutputDuplication,
}

impl Drop for FrameGuard<'_> {
    fn drop(&mut self) {
        let _ = unsafe { self.duplication.ReleaseFrame() };
    }
}

fn find_duplication() -> Result<
    (ID3D11Device, ID3D11DeviceContext, IDXGIOutputDuplication),
    String,
> {
    let factory: IDXGIFactory1 =
        unsafe { CreateDXGIFactory1() }.map_err(|e| format!("CreateDXGIFactory1 gagal: {e}"))?;
    let mut last_error = String::from("tidak ada adapter/output yang cocok");
    for i in 0..16 {
        let adapter = match unsafe { factory.EnumAdapters1(i) } {
            Ok(adapter) => adapter,
            Err(e) => {
                last_error = format!("EnumAdapters1({i}) gagal: {e}");
                break;
            }
        };
        let mut device = None;
        let mut context = None;
        let mut level = D3D_FEATURE_LEVEL::default();
        let created = unsafe {
            D3D11CreateDevice(
                Some(&*adapter),
                D3D_DRIVER_TYPE_UNKNOWN,
                HMODULE::default(),
                D3D11_CREATE_DEVICE_BGRA_SUPPORT,
                Some(&[D3D_FEATURE_LEVEL_11_0, D3D_FEATURE_LEVEL_10_0]),
                D3D11_SDK_VERSION,
                Some(&mut device),
                Some(&mut level),
                Some(&mut context),
            )
        };
        if let Err(e) = created {
            last_error = format!("D3D11CreateDevice({i}) gagal: {e}");
            continue;
        }
        let (Some(device), Some(context)) = (device, context) else {
            last_error = format!("D3D11CreateDevice({i}) tidak mengembalikan device");
            continue;
        };
        for j in 0..8 {
            let output = match unsafe { adapter.EnumOutputs(j) } {
                Ok(output) => output,
                Err(e) => {
                    last_error = format!("EnumOutputs({i},{j}) gagal: {e}");
                    break;
                }
            };
            let output1: IDXGIOutput1 = match output.cast() {
                Ok(output1) => output1,
                Err(e) => {
                    last_error = format!("Output bukan IDXGIOutput1: {e}");
                    continue;
                }
            };
            match unsafe { output1.DuplicateOutput(&device) } {
                Ok(duplication) => return Ok((device, context, duplication)),
                Err(e) => last_error = format!("DuplicateOutput({i},{j}) gagal: {e}"),
            }
        }
    }
    Err(format!("DXGI Desktop Duplication tidak tersedia: {last_error}"))
}

fn capture_once() -> Result<Vec<u8>, CaptureError> {
    let _com = ComGuard::new().map_err(CaptureError::Fatal)?;
    let (device, context, duplication) = find_duplication().map_err(CaptureError::Retry)?;
    let deadline = Instant::now() + Duration::from_millis(1500);
    let mut info = DXGI_OUTDUPL_FRAME_INFO::default();
    let mut resource = None;
    loop {
        let acquired =
            unsafe { duplication.AcquireNextFrame(ACQUIRE_TIMEOUT_MS, &mut info, &mut resource) };
        match acquired {
            Ok(()) => break,
            Err(e) if e.code() == DXGI_ERROR_WAIT_TIMEOUT => {
                if Instant::now() >= deadline {
                    return Err(CaptureError::Retry(
                        "timeout menunggu frame desktop".to_string(),
                    ));
                }
            }
            Err(e)
                if e.code() == DXGI_ERROR_ACCESS_LOST
                    || e.code() == DXGI_ERROR_NOT_CURRENTLY_AVAILABLE =>
            {
                return Err(CaptureError::Retry("akses desktop berubah".to_string()));
            }
            Err(e) => {
                return Err(CaptureError::Fatal(format!(
                    "AcquireNextFrame gagal: {e}"
                )));
            }
        }
    }
    let _frame = FrameGuard {
        duplication: &duplication,
    };
    let resource =
        resource.ok_or_else(|| CaptureError::Fatal("Frame desktop kosong".to_string()))?;
    let texture: ID3D11Texture2D = resource
        .cast()
        .map_err(|e| CaptureError::Fatal(format!("Frame bukan texture2D: {e}")))?;
    screenshot_texture::frame_texture_to_png(&device, &context, &texture).map_err(CaptureError::Fatal)
}

pub fn capture_primary_png() -> Result<Vec<u8>, String> {
    let mut last_error = String::new();
    for attempt in 0..MAX_ATTEMPTS {
        match capture_once() {
            Ok(png) => return Ok(png),
            Err(CaptureError::Fatal(message)) => return Err(message),
            Err(CaptureError::Retry(message)) => {
                last_error = message;
                if attempt + 1 == MAX_ATTEMPTS {
                    break;
                }
                std::thread::sleep(Duration::from_millis(RETRY_DELAY_MS));
            }
        }
    }
    Err(format!(
        "DXGI Desktop Duplication gagal setelah {MAX_ATTEMPTS} percobaan: {last_error}"
    ))
}
