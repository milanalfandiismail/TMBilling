use crate::utils::validators;
use serde_json::Value;

pub(super) fn validasi_nama(raw: &str) -> Result<String, String> {
    let cleaned = validators::text(raw, 2, 30, "Nama grup", true)?.to_lowercase();
    if !cleaned.chars().all(|c| {
        c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, ' ' | '_' | '-' | '"' | '\'')
    }) {
        return Err(
            "Nama grup hanya boleh berisi huruf, angka, spasi, garis bawah (_), minus (-), atau tanda kutip"
                .into(),
        );
    }
    Ok(cleaned)
}

pub(super) fn validasi_warna(raw: Option<&str>) -> String {
    let hex = raw.unwrap_or("").trim().trim_start_matches('#');
    if hex.len() == 6 && hex.chars().all(|c| c.is_ascii_hexdigit()) {
        format!("#{}", hex.to_uppercase())
    } else {
        "#888888".into()
    }
}

pub(super) fn keterangan(data: &Value) -> Result<String, String> {
    validators::text(
        data.get("keterangan").and_then(Value::as_str).unwrap_or(""),
        0,
        200,
        "Keterangan",
        false,
    )
}
