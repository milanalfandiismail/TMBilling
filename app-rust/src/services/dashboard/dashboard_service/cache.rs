use std::sync::Mutex;

use sqlx::SqlitePool;

use crate::repositories::{menu as menu_repo, transaksi as trx_repo};
use crate::state::AppState;
use crate::utils::time;

/// Omzet agregat di-cache 5 detik: dashboard mem-polling tiap detik.
static OMZET: Mutex<Option<(i64, (i64, i64))>> = Mutex::new(None);

/// Metrik hardware di-cache 5 detik; klien mem-polling tiap detik.
static METRIK: Mutex<Option<(i64, MetrikMap)>> = Mutex::new(None);

/// Kosongkan cache metrik setelah impor/restore database.
pub fn invalidate_metrik() {
    if let Ok(mut g) = METRIK.lock() {
        *g = None;
    }
}

pub(super) async fn omzet(st: &AppState) -> (i64, i64) {
    let sekarang = chrono::Utc::now().timestamp();
    if let Ok(guard) = OMZET.lock() {
        if let Some((stamp, nilai)) = *guard {
            if sekarang - stamp < 5 {
                return nilai;
            }
        }
    }
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let hari_ini = time::today_local(&tz).format("%Y-%m-%d").to_string();
    // Billing bersih: pemasukan dikurangi refund, sama seperti laporan.
    let pemasukan = trx_repo::total_pemasukan(&st.pool, Some(&hari_ini), None, None, &tz)
        .await
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, tanggal = %hari_ini, "gagal membaca total pemasukan dashboard");
            0
        });
    let refund = trx_repo::total_refund(&st.pool, Some(&hari_ini), None, None, &tz)
        .await
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, tanggal = %hari_ini, "gagal membaca total refund dashboard");
            0
        });
    let billing = pemasukan - refund;
    let kantin = menu_repo::total_pemasukan_by_date(&st.pool, Some(&hari_ini), None, None, &tz)
        .await
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, tanggal = %hari_ini, "gagal membaca total kantin dashboard");
            0
        });
    if let Ok(mut guard) = OMZET.lock() {
        *guard = Some((sekarang, (billing, kantin)));
    }
    (billing, kantin)
}

pub(super) type MetrikMap =
    std::collections::HashMap<i64, (Option<String>, Option<String>, i64, Option<String>)>;
type MetrikRow = (
    i64,
    Option<String>,
    Option<String>,
    Option<i64>,
    Option<String>,
);

pub(super) async fn metrik(pool: &SqlitePool) -> MetrikMap {
    let sekarang = chrono::Utc::now().timestamp();
    if let Ok(g) = METRIK.lock() {
        if let Some((stamp, nilai)) = g.as_ref() {
            if sekarang - stamp < 5 {
                return nilai.clone();
            }
        }
    }
    // (active_window, nic_speed, mismatch flag, mismatch_desc)
    let rows: Vec<MetrikRow> = sqlx::query_as(
        "SELECT pc_id, active_window, nic_speed, hardware_mismatch, hardware_mismatch_desc FROM hardware_monitor",
    )
    .fetch_all(pool)
    .await
    .unwrap_or_default();
    let map: MetrikMap = rows
        .into_iter()
        .map(|(id, window, nic, mismatch, desc)| (id, (window, nic, mismatch.unwrap_or(0), desc)))
        .collect();
    if let Ok(mut g) = METRIK.lock() {
        *g = Some((sekarang, map.clone()));
    }
    map
}
