use windows::Win32::Graphics::Direct3D11::{
    ID3D11Device, ID3D11DeviceContext, ID3D11Texture2D, D3D11_CPU_ACCESS_READ,
    D3D11_MAP_READ, D3D11_TEXTURE2D_DESC, D3D11_USAGE_STAGING,
    D3D11_MAPPED_SUBRESOURCE,
};

use super::screenshot_frame;

pub(crate) fn frame_texture_to_png(
    device: &ID3D11Device,
    context: &ID3D11DeviceContext,
    texture: &ID3D11Texture2D,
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
    let result = if mapped.pData.is_null() {
        Err("Data staging kosong".to_string())
    } else {
        let row_pitch = mapped.RowPitch as usize;
        let height = desc.Height as usize;
        let size = row_pitch
            .checked_mul(height)
            .ok_or_else(|| "Ukuran frame terlalu besar".to_string())?;
        let bytes = unsafe { std::slice::from_raw_parts(mapped.pData as *const u8, size) };
        let rgba = screenshot_frame::frame_to_rgba(bytes, desc.Width as usize, height, row_pitch)?;
        screenshot_frame::encode_png_rgba(desc.Width, desc.Height, rgba)
    };
    unsafe { context.Unmap(&staging, 0) };
    result
}
