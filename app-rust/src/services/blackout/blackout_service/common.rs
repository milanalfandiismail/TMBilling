use crate::models::sesi::Sesi;

/// Threshold default (menit) bila tidak ada parameter: `BLACKOUT_THRESHOLD_MINUTES` (default 60).
pub fn threshold_default() -> i64 {
    std::env::var("BLACKOUT_THRESHOLD_MINUTES")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(60)
}

pub(super) fn label(sesi: &Sesi) -> String {
    match sesi.tipe.as_str() {
        "member" => format!(
            "Member:{}",
            sesi.member_username.clone().unwrap_or_default()
        ),
        _ => format!(
            "Guest:{}",
            sesi.nama_guest.clone().unwrap_or_else(|| "Guest".into())
        ),
    }
}
