use sqlx::SqlitePool;

use super::common::{filter_sql, BILLING};

/// `(metode, total)` billing per metode pembayaran (gross - refund).
pub async fn breakdown_metode(
    pool: &SqlitePool,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    metode: Option<&str>,
    q: Option<&str>,
    tz_name: &str,
) -> sqlx::Result<Vec<(String, i64)>> {
    let (clause, binds) = filter_sql(tanggal, kasir_id, metode, q, tz_name);
    let sql = format!(
        "SELECT CASE WHEN COALESCE(t.metode_pembayaran,'') IN ('','Cash') THEN 'Tunai'
                     ELSE t.metode_pembayaran END AS m,
                COALESCE(SUM(t.jumlah),0)
         FROM transaksi t WHERE t.jenis NOT IN ('tutup_sesi','pindah_pc'){clause}
         GROUP BY m ORDER BY 2 DESC"
    );
    let mut q2 = sqlx::query_as::<_, (String, i64)>(&sql);
    for b in &binds {
        q2 = q2.bind(b.clone());
    }
    q2.fetch_all(pool).await
}

/// Breakdown per metode pembayaran lengkap dengan `(metode, net, gross, refund)` dalam satu query agregat.
pub async fn breakdown_metode_summary(
    pool: &SqlitePool,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    metode: Option<&str>,
    q: Option<&str>,
    tz_name: &str,
) -> sqlx::Result<Vec<(String, i64, i64, i64)>> {
    let (clause, binds) = filter_sql(tanggal, kasir_id, metode, q, tz_name);
    let sql = format!(
        "SELECT CASE WHEN COALESCE(t.metode_pembayaran,'') IN ('','Cash') THEN 'Tunai'
                     ELSE t.metode_pembayaran END AS m,
                COALESCE(SUM(t.jumlah),0) AS total,
                COALESCE(SUM(CASE WHEN {BILLING} THEN t.jumlah ELSE 0 END),0) AS gross,
                COALESCE(SUM(CASE WHEN t.jenis = 'refund_paket' THEN ABS(t.jumlah) ELSE 0 END),0) AS refund
         FROM transaksi t WHERE t.jenis NOT IN ('tutup_sesi','pindah_pc'){clause}
         GROUP BY m ORDER BY 2 DESC"
    );
    let mut q2 = sqlx::query_as::<_, (String, i64, i64, i64)>(&sql);
    for b in &binds {
        q2 = q2.bind(b.clone());
    }
    q2.fetch_all(pool).await
}
