use sqlx::SqlitePool;

use super::common::{filter_sql, scalar, BILLING};

pub async fn total_pemasukan(
    pool: &SqlitePool,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    metode: Option<&str>,
    tz_name: &str,
) -> sqlx::Result<i64> {
    let (clause, binds) = filter_sql(tanggal, kasir_id, metode, None, tz_name);
    scalar(
        &format!("SELECT COALESCE(SUM(t.jumlah),0) FROM transaksi t WHERE {BILLING}{clause}"),
        &binds,
        pool,
    )
    .await
}

pub async fn total_refund(
    pool: &SqlitePool,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    metode: Option<&str>,
    tz_name: &str,
) -> sqlx::Result<i64> {
    let (clause, binds) = filter_sql(tanggal, kasir_id, metode, None, tz_name);
    scalar(
        &format!("SELECT COALESCE(SUM(ABS(t.jumlah)),0) FROM transaksi t WHERE t.jenis = 'refund_paket'{clause}"),
        &binds,
        pool,
    )
    .await
}

pub async fn pendapatan_kategori(
    pool: &SqlitePool,
    tipe: &str,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    metode: Option<&str>,
    tz_name: &str,
) -> sqlx::Result<i64> {
    let (clause, binds) = filter_sql(tanggal, kasir_id, metode, None, tz_name);
    let mut semua = binds.clone();
    semua.insert(0, tipe.to_string());
    scalar(
        &format!(
            "SELECT COALESCE(SUM(t.jumlah),0) FROM transaksi t JOIN sesi s ON s.id = t.sesi_id
             WHERE {BILLING} AND s.tipe = ?{clause}"
        ),
        &semua,
        pool,
    )
    .await
}
