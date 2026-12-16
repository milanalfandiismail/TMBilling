use serde_json::{json, Value};

use super::metode::{grouped, metode_terkonfigurasi, scalar};
use crate::models::shift::ShiftRecord;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::time::{format_display, parse_dt};

/// Ringkasan pendapatan shift pada titik `akhir`.
pub(super) async fn hitung(
    st: &AppState,
    shift: &ShiftRecord,
    akhir: &str,
) -> Result<Value, String> {
    let awal = shift.waktu_mulai.clone().ok_or("Shift tidak ditemukan")?;
    let pool = &st.pool;

    let billing_gross = scalar(
        pool,
        "SELECT COALESCE(SUM(jumlah), 0) FROM transaksi WHERE dibuat_pada >= ? AND dibuat_pada <= ? \
         AND jumlah > 0 AND jenis NOT IN ('tutup_sesi', 'pindah_pc', 'refund_paket')",
        &awal,
        akhir,
    )
    .await?;
    let total_kantin = scalar(
        pool,
        "SELECT COALESCE(SUM(total_harga), 0) FROM transaksi_menu WHERE tanggal >= ? AND tanggal <= ?",
        &awal,
        akhir,
    )
    .await?;

    let mut refund_map = std::collections::HashMap::new();
    let mut total_refund = 0i64;
    for (m, total) in grouped(
        pool,
        "SELECT metode_pembayaran, SUM(jumlah) FROM transaksi WHERE dibuat_pada >= ? \
         AND dibuat_pada <= ? AND jenis = 'refund_paket' GROUP BY metode_pembayaran",
        &awal,
        akhir,
    )
    .await?
    {
        let nilai = total.abs();
        *refund_map.entry(m).or_insert(0) += nilai;
        total_refund += nilai;
    }
    let total_billing = billing_gross - total_refund;

    let billing_map: std::collections::HashMap<String, i64> = grouped(
        pool,
        "SELECT metode_pembayaran, SUM(jumlah) FROM transaksi WHERE dibuat_pada >= ? \
         AND dibuat_pada <= ? AND jumlah > 0 \
         AND jenis NOT IN ('tutup_sesi', 'pindah_pc', 'refund_paket') \
         GROUP BY metode_pembayaran",
        &awal,
        akhir,
    )
    .await?
    .into_iter()
    .collect();
    let kantin_map: std::collections::HashMap<String, i64> = grouped(
        pool,
        "SELECT metode_pembayaran, SUM(total_harga) FROM transaksi_menu WHERE tanggal >= ? \
         AND tanggal <= ? GROUP BY metode_pembayaran",
        &awal,
        akhir,
    )
    .await?
    .into_iter()
    .collect();

    let tunai = "Tunai".to_string();
    let refund_tunai = *refund_map.get(&tunai).unwrap_or(&0);
    let billing_tunai_net = *billing_map.get(&tunai).unwrap_or(&0) - refund_tunai;
    let kantin_tunai = *kantin_map.get(&tunai).unwrap_or(&0);
    let total_tunai_bersih = billing_tunai_net + kantin_tunai;

    let configured = metode_terkonfigurasi(settings_service::get(st, "payment_methods").await);
    let mut semua: std::collections::BTreeSet<String> = std::collections::BTreeSet::new();
    for m in configured
        .iter()
        .chain(billing_map.keys())
        .chain(kantin_map.keys())
        .chain(refund_map.keys())
    {
        if m != "Tunai" {
            semua.insert(m.clone());
        }
    }
    let mut urut: Vec<String> = Vec::new();
    for m in &configured {
        if semua.contains(m) && !urut.contains(m) {
            urut.push(m.clone());
        }
    }
    for m in semua {
        if !urut.contains(&m) {
            urut.push(m);
        }
    }

    let mut non_tunai = Vec::new();
    let mut total_non_tunai = 0i64;
    let mut breakdown = serde_json::Map::new();
    breakdown.insert("Tunai".into(), json!(total_tunai_bersih));
    for m in urut {
        let b_gross = *billing_map.get(&m).unwrap_or(&0);
        let r_val = *refund_map.get(&m).unwrap_or(&0);
        let b_net = b_gross - r_val;
        let k_val = *kantin_map.get(&m).unwrap_or(&0);
        let t_val = b_net + k_val;
        non_tunai.push(json!({
            "method": m,
            "billing": b_net,
            "kantin": k_val,
            "refund": r_val,
            "total": t_val,
        }));
        total_non_tunai += t_val;
        breakdown.insert(m, json!(t_val));
    }

    let rincian = json!({
        "tunai": {
            "billing": billing_tunai_net,
            "kantin": kantin_tunai,
            "refund": refund_tunai,
            "total": total_tunai_bersih,
        },
        "non_tunai": non_tunai,
        "total_non_tunai": total_non_tunai,
    });
    let total_seharusnya = shift.modal_awal + total_tunai_bersih;
    let tz = crate::services::settings::settings_service::active_timezone(st).await;

    Ok(json!({
        "shift_id": shift.id,
        "kasir_nama": shift.kasir_label(),
        "waktu_mulai": shift.waktu_mulai.as_deref().and_then(parse_dt)
            .map(|d| format_display(d, &tz)),
        "waktu_selesai": shift.waktu_selesai.as_deref().and_then(parse_dt)
            .map(|d| format_display(d, &tz)),
        "modal_awal": shift.modal_awal,
        "total_billing": total_billing,
        "total_refund": total_refund,
        "total_kantin": total_kantin,
        "total_pendapatan": total_billing + total_kantin,
        "total_seharusnya": total_seharusnya,
        "uang_fisik": shift.uang_fisik,
        "selisih": shift.selisih,
        "catatan": shift.catatan.clone().unwrap_or_default(),
        "status": shift.status,
        "breakdown": breakdown,
        "rincian_pembayaran": rincian,
        "detail_metode": rincian,
    }))
}
