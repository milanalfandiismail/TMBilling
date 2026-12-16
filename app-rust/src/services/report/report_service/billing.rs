use serde_json::{json, Value};

use super::common::{breakdown_counts, nama_pelanggan};
use super::types::{pagination_args, parse_tanggal, Hasil};
use crate::repositories::{menu as menu_repo, transaksi as trx_repo};
use crate::state::AppState;
use crate::utils::time;

pub async fn billing(
    st: &AppState,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    page: Option<i64>,
    per_page: Option<i64>,
    metode: Option<&str>,
    q: Option<&str>,
) -> Hasil<Value> {
    let tanggal = parse_tanggal(tanggal)?;
    let (page, per) = pagination_args(page, per_page, 10)?;
    let t = tanggal.as_deref();
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let gross = trx_repo::total_pemasukan(&st.pool, t, kasir_id, metode, &tz).await?;
    let refund = trx_repo::total_refund(&st.pool, t, kasir_id, metode, &tz).await?;
    let kantin = menu_repo::total_pemasukan_by_date(&st.pool, t, kasir_id, metode, &tz).await?;
    let guest = trx_repo::pendapatan_kategori(&st.pool, "guest", t, kasir_id, metode, &tz).await?;
    let member =
        trx_repo::pendapatan_kategori(&st.pool, "member", t, kasir_id, metode, &tz).await?;

    let offset = (page - 1) * per;
    let (rows, total) = trx_repo::history_paginated(
        &st.pool,
        trx_repo::HistoryQuery {
            tanggal: t,
            kasir_id,
            metode,
            q,
            limit: per,
            offset,
            tz_name: &tz,
        },
    )
    .await?;
    let breakdown =
        trx_repo::breakdown_metode_summary(&st.pool, t, kasir_id, metode, q, &tz).await?;
    let counts = breakdown_counts(&st.pool, t, kasir_id, metode, q, &tz).await?;

    let mut breakdown_map = serde_json::Map::new();
    for (m, total_n, gross_m, refund_m) in &breakdown {
        let (count, refund_count) = counts.get(m).copied().unwrap_or((0, 0));
        breakdown_map.insert(
            m.clone(),
            json!({
                "count": count,
                "total": *total_n,
                "gross": *gross_m,
                "refund": *refund_m,
                "refund_count": refund_count,
            }),
        );
    }

    let data: Vec<Value> = rows
        .iter()
        .map(|r| {
            json!({
                "id": r.id,
                "no_nota": r.no_nota.clone().unwrap_or_else(|| format!("OLD-{}", r.id)),
                "tanggal": r.dibuat_pada.as_deref().and_then(time::parse_dt)
                    .map(|d| time::format_display(d, &tz))
                    .unwrap_or_default(),
                "waktu": r.dibuat_pada.as_deref().and_then(time::parse_dt)
                    .map(|d| time::format_display(d, &tz))
                    .unwrap_or_default(),
                "pc_kode": r.pc_kode.clone().unwrap_or_else(|| "-".into()),
                "nama_pelanggan": nama_pelanggan(r.member_nama.as_deref(), r.guest_nama.as_deref()),
                "paket_nama": r.paket_nama.clone()
                    .or_else(|| r.keterangan.clone())
                    .filter(|s| !s.is_empty())
                    .unwrap_or_else(|| "-".into()),
                "jenis": r.jenis,
                "keterangan": r.keterangan.clone().unwrap_or_default(),
                "menit": r.menit,
                "jumlah": r.jumlah,
                "metode_pembayaran": r.metode_pembayaran.clone().unwrap_or_else(|| "Tunai".into()),
                "operator": r.operator.clone().unwrap_or_default(),
                "kasir_nama": r.operator.clone().unwrap_or_else(|| "System".into()),
                "is_refunded": r.is_refunded,
            })
        })
        .collect();

    let pages = if total == 0 {
        0
    } else {
        (total + per - 1) / per
    };
    Ok(json!({
        "status": "success",
        "tanggal": tanggal.clone().unwrap_or_else(|| "Semua Tanggal".into()),
        "page": page,
        "pages": pages,
        "total": total,
        "has_next": page < pages,
        "has_prev": page > 1,
        "per_page": per,
        "total_pendapatan": gross - refund + kantin,
        "total_pendapatan_billing": gross - refund,
        "total_pendapatan_billing_gross": gross,
        "total_billing": gross - refund,
        "total_billing_gross": gross,
        "total_refund": refund,
        "total_kantin": kantin,
        "total_guest": guest,
        "total_member": member,
        "breakdown": breakdown.iter().map(|(m, net, _gross, _ref)| json!({"metode": m, "total": net})).collect::<Vec<_>>(),
        "breakdown_metode": Value::Object(breakdown_map),
        "data": data,
    }))
}
