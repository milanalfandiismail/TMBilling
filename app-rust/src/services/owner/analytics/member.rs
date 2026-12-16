use super::common::hari_lokal;
use crate::state::AppState;
use chrono::NaiveDate;
use std::collections::HashMap;

pub(super) async fn tren_member(
    st: &AppState,
    tzname: &str,
    hari: &[NaiveDate],
    lo: &str,
    hi: &str,
) -> Result<(Vec<i64>, Vec<i64>), String> {
    let posisi: HashMap<NaiveDate, usize> = hari.iter().enumerate().map(|(i, d)| (*d, i)).collect();
    let nol = || vec![0i64; hari.len()];

    // 3. Tren member baru & kadaluarsa.
    let mut baru = nol();
    let mut keluar = nol();
    let baris: Vec<(Option<String>, Option<String>)> = sqlx::query_as(
        "SELECT dibuat_pada, kadaluarsa_pada FROM member WHERE (dibuat_pada >= ? AND dibuat_pada < ?) OR (kadaluarsa_pada >= ? AND kadaluarsa_pada < ?)",
    )
    .bind(lo)
    .bind(hi)
    .bind(lo)
    .bind(hi)
    .fetch_all(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    for (dibuat, kedaluwarsa) in baris {
        if let Some(i) = hari_lokal(dibuat.as_deref(), tzname).and_then(|d| posisi.get(&d).copied())
        {
            baru[i] += 1;
        }
        if let Some(i) =
            hari_lokal(kedaluwarsa.as_deref(), tzname).and_then(|d| posisi.get(&d).copied())
        {
            keluar[i] += 1;
        }
    }
    Ok((baru, keluar))
}
