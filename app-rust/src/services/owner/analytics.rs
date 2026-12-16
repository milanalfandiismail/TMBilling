//! Analytics owner: pendapatan harian, jam sibuk, tren member, paket terlaris, kasir, refund.

mod common;
mod heatmap;
mod kasir;
mod member;
mod paket;
mod pendapatan;
mod refund;

use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::time;
use chrono::{Duration, NaiveDate};
use serde_json::{json, Value};

pub async fn analytics(
    st: &AppState,
    start: Option<&str>,
    end: Option<&str>,
    refresh: bool,
) -> Result<Value, String> {
    let tzname = settings_service::get_or(st, "timezone", time::DEFAULT_TZ).await;
    let hari_ini = time::today_local(&tzname);
    let akhir = match end {
        Some(s) => common::tanggal(s)?,
        None => hari_ini,
    };
    let awal = match start {
        Some(s) => common::tanggal(s)?,
        None => akhir - Duration::days(6),
    };
    if awal > akhir {
        return Err("Tanggal awal harus sebelum tanggal akhir".into());
    }
    if (akhir - awal).num_days() > 366 {
        return Err("Rentang tanggal maksimal 366 hari".into());
    }

    let kunci = format!("{}|{}", awal, akhir);
    if !refresh {
        if let Some(cached) = st.analytics_cache.get(&kunci) {
            return Ok(cached);
        }
    }

    // Batas query UTC: tengah malam lokal tanggal awal sampai sehari setelah tanggal akhir.
    let (lo, hi) = time::day_range_utc(awal, &tzname);

    let mut hari: Vec<NaiveDate> = Vec::new();
    let mut d = awal;
    while d <= akhir {
        hari.push(d);
        d += Duration::days(1);
    }
    let labels: Vec<String> = hari
        .iter()
        .map(|d| d.format("%d/%m/%Y").to_string())
        .collect();

    let (billing, kantin) = pendapatan::pendapatan_harian(st, &tzname, &hari, &lo, &hi).await?;
    let (jam_labels, jam_data) = heatmap::heatmap_jam_sibuk(st, &tzname, &lo, &hi).await?;
    let (baru, keluar) = member::tren_member(st, &tzname, &hari, &lo, &hi).await?;
    let (paket_labels, paket_data, paket_warna) = paket::top_paket(st, &lo, &hi).await?;
    let (kasir_labels, kasir_data) = kasir::pendapatan_per_kasir(st, &lo, &hi).await?;
    let (total, refund, rate) = refund::refund_rate(st, &lo, &hi).await?;

    let hasil = json!({
        "pendapatan_harian": {"labels": labels, "billing": billing, "kantin": kantin},
        "heatmap_jam_sibuk": {"labels": jam_labels, "data": jam_data},
        "member_trend": {"labels": labels, "baru": baru, "kadaluarsa": keluar},
        "top_paket": {"labels": paket_labels, "data": paket_data, "colors": paket_warna},
        "pendapatan_per_kasir": {"labels": kasir_labels, "data": kasir_data},
        "refund_rate": {"total": total, "refund": refund, "refund_rate": rate},
    });

    st.analytics_cache.set(&kunci, hasil.clone());
    Ok(hasil)
}
