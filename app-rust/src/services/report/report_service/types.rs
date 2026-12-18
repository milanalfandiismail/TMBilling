pub struct Salah {
    pub status: u16,
    pub pesan: String,
}

impl Salah {
    pub(super) fn baru(status: u16, pesan: impl Into<String>) -> Self {
        Salah {
            status,
            pesan: pesan.into(),
        }
    }
}

impl From<anyhow::Error> for Salah {
    fn from(e: anyhow::Error) -> Self {
        Salah::baru(500, e.to_string())
    }
}

impl From<sqlx::Error> for Salah {
    fn from(e: sqlx::Error) -> Self {
        Salah::baru(500, e.to_string())
    }
}

pub type Hasil<T> = Result<T, Salah>;

/// `None` untuk "semua tanggal"; selain itu wajib format YYYY-MM-DD.
pub fn parse_tanggal(raw: Option<&str>) -> Hasil<Option<String>> {
    match raw.map(|s| s.trim().to_string()) {
        None => Ok(None),
        Some(t)
            if t.is_empty() || matches!(t.to_lowercase().as_str(), "all" | "semua" | "none") =>
        {
            Ok(None)
        }
        Some(t) => match chrono::NaiveDate::parse_from_str(&t, "%Y-%m-%d") {
            Ok(d) => Ok(Some(d.format("%Y-%m-%d").to_string())),
            Err(_) => Err(Salah::baru(400, "Format tanggal salah. Gunakan YYYY-MM-DD")),
        },
    }
}

pub fn pagination_args(page: Option<i64>, per_page: Option<i64>, bawaan: i64) -> Hasil<(i64, i64)> {
    let page = page.unwrap_or(1);
    let per = per_page.unwrap_or(bawaan);
    if page < 1 {
        return Err(Salah::baru(400, "Parameter page harus >= 1"));
    }
    if !(1..=1_000).contains(&per) {
        return Err(Salah::baru(400, "Parameter per_page harus 1..1000"));
    }
    Ok((page, per))
}
