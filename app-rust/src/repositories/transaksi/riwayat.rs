use sqlx::SqlitePool;

use crate::models::transaksi::Transaksi;

use super::common::{filter_sql, scalar, SELECT};

pub async fn get_by_no_nota(pool: &SqlitePool, no_nota: &str) -> sqlx::Result<Option<Transaksi>> {
    sqlx::query_as::<_, Transaksi>(&format!("{SELECT} WHERE t.no_nota = ? LIMIT 1"))
        .bind(no_nota)
        .fetch_optional(pool)
        .await
}

pub struct HistoryQuery<'a> {
    pub tanggal: Option<&'a str>,
    pub kasir_id: Option<i64>,
    pub metode: Option<&'a str>,
    pub q: Option<&'a str>,
    pub limit: i64,
    pub offset: i64,
    pub tz_name: &'a str,
}

pub async fn history_paginated(
    pool: &SqlitePool,
    params: HistoryQuery<'_>,
) -> sqlx::Result<(Vec<Transaksi>, i64)> {
    let HistoryQuery {
        tanggal,
        kasir_id,
        metode,
        q,
        limit,
        offset,
        tz_name,
    } = params;
    let (clause, binds) = filter_sql(tanggal, kasir_id, metode, q, tz_name);
    // Sama seperti Python: nota tutup sesi (no_nota NULL) bukan baris laporan billing.
    let total = scalar(
        &format!("SELECT COUNT(*) FROM transaksi t WHERE t.no_nota IS NOT NULL{clause}"),
        &binds,
        pool,
    )
    .await?;
    let sql =
        format!("{SELECT} WHERE t.no_nota IS NOT NULL{clause} ORDER BY t.id DESC LIMIT ? OFFSET ?");
    let mut s = sqlx::query_as::<_, Transaksi>(&sql);
    for b in &binds {
        s = s.bind(b.clone());
    }
    let rows = s.bind(limit).bind(offset).fetch_all(pool).await?;
    Ok((rows, total))
}

pub async fn tanggal_unik(pool: &SqlitePool, tz_name: &str) -> sqlx::Result<Vec<String>> {
    let mod_str = crate::utils::time::sqlite_tz_modifier(tz_name);
    sqlx::query_scalar(
        "SELECT DISTINCT date(dibuat_pada, ?) AS t FROM transaksi WHERE dibuat_pada IS NOT NULL ORDER BY t DESC",
    )
    .bind(mod_str)
    .fetch_all(pool)
    .await
}

pub async fn delete_by_id(pool: &SqlitePool, id: i64) -> sqlx::Result<bool> {
    let res = sqlx::query("DELETE FROM transaksi WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(res.rows_affected() > 0)
}

pub async fn delete_by_date(pool: &SqlitePool, tanggal: &str, tz_name: &str) -> sqlx::Result<u64> {
    let Some((start, end)) = crate::utils::time::day_range_utc_str(tanggal, tz_name) else {
        return Ok(0);
    };
    let res = sqlx::query("DELETE FROM transaksi WHERE dibuat_pada >= ? AND dibuat_pada < ?")
        .bind(start)
        .bind(end)
        .execute(pool)
        .await?;
    Ok(res.rows_affected())
}

pub async fn delete_all(pool: &SqlitePool) -> sqlx::Result<u64> {
    let res = sqlx::query("DELETE FROM transaksi").execute(pool).await?;
    Ok(res.rows_affected())
}

pub async fn distinct_remote_operators(pool: &SqlitePool) -> sqlx::Result<Vec<String>> {
    sqlx::query_scalar(
        "SELECT DISTINCT operator FROM transaksi WHERE operator IS NOT NULL AND operator != '' ORDER BY operator",
    )
    .fetch_all(pool)
    .await
}
