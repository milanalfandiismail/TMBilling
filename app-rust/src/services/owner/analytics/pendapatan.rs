use super::common::hari_lokal;
use crate::state::AppState;
use chrono::NaiveDate;
use std::collections::HashMap;

pub(super) async fn pendapatan_harian(
    st: &AppState,
    tzname: &str,
    hari: &[NaiveDate],
    lo: &str,
    hi: &str,
) -> Result<(Vec<i64>, Vec<i64>), String> {
    let posisi: HashMap<NaiveDate, usize> = hari.iter().enumerate().map(|(i, d)| (*d, i)).collect();
    let nol = || vec![0i64; hari.len()];

    // 1. Pendapatan harian: billing (berkas transaksi) + kantin.
    let mut billing = nol();
    let baris: Vec<(Option<String>, Option<i64>)> = sqlx::query_as(
        "SELECT dibuat_pada, jumlah FROM transaksi WHERE dibuat_pada >= ? AND dibuat_pada < ? AND jumlah != 0",
    )
    .bind(lo)
    .bind(hi)
    .fetch_all(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    for (waktu, jumlah) in baris {
        if let Some(i) = hari_lokal(waktu.as_deref(), tzname).and_then(|d| posisi.get(&d).copied())
        {
            billing[i] += jumlah.unwrap_or(0);
        }
    }

    let mut kantin = nol();
    let baris: Vec<(Option<String>, Option<i64>)> = sqlx::query_as(
        "SELECT tanggal, total_harga FROM transaksi_menu WHERE tanggal >= ? AND tanggal < ?",
    )
    .bind(lo)
    .bind(hi)
    .fetch_all(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    for (waktu, total) in baris {
        if let Some(i) = hari_lokal(waktu.as_deref(), tzname).and_then(|d| posisi.get(&d).copied())
        {
            kantin[i] += total.unwrap_or(0);
        }
    }

    Ok((billing, kantin))
}
