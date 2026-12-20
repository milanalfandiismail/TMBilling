use windows::Win32::Graphics::Direct3D11::{
    ID3D11Device, ID3D11DeviceContext, ID3D11Texture2D, D3D11_CPU_ACCESS_READ,
    D3D11_MAP_READ, D3D11_MAPPED_SUBRESOURCE, D3D11_TEXTURE2D_DESC, D3D11_USAGE_STAGING,
};
use windows::Win32::Graphics::Dxgi::Common::{
    DXGI_MODE_ROTATION, DXGI_MODE_ROTATION_IDENTITY, DXGI_MODE_ROTATION_ROTATE180,
    DXGI_MODE_ROTATION_ROTATE270, DXGI_MODE_ROTATION_ROTATE90, DXGI_MODE_ROTATION_UNSPECIFIED,
};

use super::screenshot_frame;

struct MappedGuard<'a> {
    context: &'a ID3D11DeviceContext,
    texture: &'a ID3D11Texture2D,
}

impl Drop for MappedGuard<'_> {
    fn drop(&mut self) {
        unsafe { self.context.Unmap(self.texture, 0) };
    }
}

pub(crate) fn frame_texture_to_png(
    device: &ID3D11Device,
    context: &ID3D11DeviceContext,
    texture: &ID3D11Texture2D,
    rotation: DXGI_MODE_ROTATION,
) -> Result<Vec<u8>, String> {
    let mut desc = D3D11_TEXTURE2D_DESC::default();
    unsafe { texture.GetDesc(&mut desc) };
    if desc.Width == 0 || desc.Height == 0 {
        return Err("Dimensi frame desktop nol".to_string());
    }
    let staging_desc = D3D11_TEXTURE2D_DESC {
        Width: desc.Width,
        Height: desc.Height,
        MipLevels: 1,
        ArraySize: 1,
        Format: desc.Format,
        SampleDesc: desc.SampleDesc,
        Usage: D3D11_USAGE_STAGING,
        BindFlags: 0,
        CPUAccessFlags: D3D11_CPU_ACCESS_READ.0 as u32,
        MiscFlags: 0,
    };
    let mut staging = None;
    unsafe { device.CreateTexture2D(&staging_desc, None, Some(&mut staging)) }
        .map_err(|e| format!("CreateTexture2D staging gagal: {e}"))?;
    let staging = staging.ok_or_else(|| "Staging texture kosong".to_string())?;
    unsafe { context.CopyResource(&staging, texture) };
    let mut mapped = D3D11_MAPPED_SUBRESOURCE::default();
    unsafe { context.Map(&staging, 0, D3D11_MAP_READ, 0, Some(&mut mapped)) }
        .map_err(|e| format!("Map staging gagal: {e}"))?;
    let _mapped_guard = MappedGuard {
        context,
        texture: &staging,
    };
    if mapped.pData.is_null() {
        return Err("Data staging kosong".to_string());
    }
    let row_pitch = mapped.RowPitch as usize;
    let height = desc.Height as usize;
    let size = row_pitch
        .checked_mul(height)
        .ok_or_else(|| "Ukuran frame terlalu besar".to_string())?;
    let bytes = unsafe { std::slice::from_raw_parts(mapped.pData as *const u8, size) };
    let rgba = screenshot_frame::frame_to_rgba(bytes, desc.Width as usize, height, row_pitch)?;
    let (rgba, width, height) = rotate_rgba(rgba, desc.Width as usize, height, rotation)?;
    screenshot_frame::ensure_visible_rgba(&rgba)?;
    screenshot_frame::encode_png_rgba(width as u32, height as u32, rgba)
}

pub(crate) fn rotate_rgba(
    rgba: Vec<u8>,
    width: usize,
    height: usize,
    rotation: DXGI_MODE_ROTATION,
) -> Result<(Vec<u8>, usize, usize), String> {
    let expected = width
        .checked_mul(height)
        .and_then(|count| count.checked_mul(4))
        .ok_or_else(|| "Ukuran gambar terlalu besar".to_string())?;
    if rgba.len() != expected {
        return Err("Ukuran buffer RGBA tidak sesuai dimensi".to_string());
    }
    match rotation {
        DXGI_MODE_ROTATION_IDENTITY | DXGI_MODE_ROTATION_UNSPECIFIED => Ok((rgba, width, height)),
        DXGI_MODE_ROTATION_ROTATE180 => {
            let mut out = vec![0u8; rgba.len()];
            for y in 0..height {
                for x in 0..width {
                    let src = (y * width + x) * 4;
                    let dst = ((height - 1 - y) * width + (width - 1 - x)) * 4;
                    out[dst..dst + 4].copy_from_slice(&rgba[src..src + 4]);
                }
            }
            Ok((out, width, height))
        }
        DXGI_MODE_ROTATION_ROTATE90 => {
            let mut out = vec![0u8; rgba.len()];
            for y in 0..height {
                for x in 0..width {
                    let src = (y * width + x) * 4;
                    let dst = ((width - 1 - x) * height + y) * 4;
                    out[dst..dst + 4].copy_from_slice(&rgba[src..src + 4]);
                }
            }
            Ok((out, height, width))
        }
        DXGI_MODE_ROTATION_ROTATE270 => {
            let mut out = vec![0u8; rgba.len()];
            for y in 0..height {
                for x in 0..width {
                    let src = (y * width + x) * 4;
                    let dst = (x * height + (height - 1 - y)) * 4;
                    out[dst..dst + 4].copy_from_slice(&rgba[src..src + 4]);
                }
            }
            Ok((out, height, width))
        }
        other => Err(format!("Mode rotasi DXGI tidak dikenal: {}", other.0)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_pixels(ids: &[u8]) -> Vec<u8> {
        ids.iter().flat_map(|id| [*id, *id, *id, 255]).collect()
    }

    fn ids(bytes: &[u8]) -> Vec<u8> {
        bytes.chunks_exact(4).map(|p| p[0]).collect()
    }

    #[test]
    fn rotate_identity_keeps_pixels_and_dimensions() {
        let input = make_pixels(&[1, 2, 3, 4, 5, 6]);
        let (out, w, h) = rotate_rgba(input.clone(), 2, 3, DXGI_MODE_ROTATION_IDENTITY).unwrap();
        assert_eq!((w, h), (2, 3));
        assert_eq!(out, input);
    }

    #[test]
    fn rotate_90_counter_clockwise_restores_upright() {
        let (out, w, h) =
            rotate_rgba(make_pixels(&[1, 2, 3, 4, 5, 6]), 2, 3, DXGI_MODE_ROTATION_ROTATE90)
                .unwrap();
        assert_eq!((w, h), (3, 2));
        assert_eq!(ids(&out), vec![2, 4, 6, 1, 3, 5]);
    }

    #[test]
    fn rotate_180_and_270_are_correct() {
        let (out, w, h) =
            rotate_rgba(make_pixels(&[1, 2, 3, 4, 5, 6]), 2, 3, DXGI_MODE_ROTATION_ROTATE180)
                .unwrap();
        assert_eq!((w, h), (2, 3));
        assert_eq!(ids(&out), vec![6, 5, 4, 3, 2, 1]);
        let (out, w, h) =
            rotate_rgba(make_pixels(&[1, 2, 3, 4, 5, 6]), 2, 3, DXGI_MODE_ROTATION_ROTATE270)
                .unwrap();
        assert_eq!((w, h), (3, 2));
        assert_eq!(ids(&out), vec![5, 3, 1, 6, 4, 2]);
    }

    #[test]
    fn rotate_rejects_unknown_mode() {
        let result = rotate_rgba(make_pixels(&[1]), 1, 1, DXGI_MODE_ROTATION(99));
        assert!(result.is_err());
    }
}
