use crate::utils::time;
use chrono::NaiveDate;

pub(super) const WARNA: [&str; 6] = [
    "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#6b7280",
];

pub(super) fn tanggal(raw: &str) -> Result<NaiveDate, String> {
    NaiveDate::parse_from_str(raw, "%Y-%m-%d")
        .map_err(|_| "Format tanggal harus YYYY-MM-DD".to_string())
}

pub(super) fn hari_lokal(raw: Option<&str>, tzname: &str) -> Option<NaiveDate> {
    let dt = raw.and_then(time::parse_dt)?;
    Some(
        chrono::DateTime::<chrono::Utc>::from_naive_utc_and_offset(dt, chrono::Utc)
            .with_timezone(&time::tz(tzname))
            .date_naive(),
    )
}
