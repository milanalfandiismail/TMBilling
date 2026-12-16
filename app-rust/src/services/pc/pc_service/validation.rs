pub(super) fn validasi_kode(kode: &str) -> Result<String, String> {
    let kode = kode.trim().to_uppercase();
    if kode.is_empty() {
        return Err("Kode PC wajib diisi".into());
    }
    if kode.chars().count() > 11 {
        return Err("Kode PC maksimal 11 karakter".into());
    }
    if !kode
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_'))
    {
        return Err(
            "Kode PC hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_)"
                .into(),
        );
    }
    Ok(kode)
}
