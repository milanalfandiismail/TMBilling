use sqlx::SqlitePool;

use super::baca::SELECT;
use crate::models::sesi::Sesi;

/// Daftar audit blackout; rentang tanggal lokal dikonversi pemanggil ke batas UTC.
pub async fn blackout_audit_list(
    pool: &SqlitePool,
    range: Option<(String, String)>,
) -> sqlx::Result<Vec<Sesi>> {
    let sql = format!(
        "{SELECT} WHERE s.is_blackout_suspect = 1{} ORDER BY s.mulai_pada DESC",
        if range.is_some() {
            " AND s.mulai_pada >= ? AND s.mulai_pada < ?"
        } else {
            ""
        }
    );
    let mut q = sqlx::query_as::<_, Sesi>(&sql);
    if let Some((start, end)) = range {
        q = q.bind(start).bind(end);
    }
    q.fetch_all(pool).await
}

pub async fn blackout_audit_dates(pool: &SqlitePool) -> sqlx::Result<Vec<String>> {
    sqlx::query_scalar(
        "SELECT mulai_pada FROM sesi WHERE is_blackout_suspect = 1 AND mulai_pada IS NOT NULL",
    )
    .fetch_all(pool)
    .await
}

/// Hapus catatan audit yang sudah resolved pada satu rentang tanggal (UTC).
pub async fn delete_resolved_blackout(
    pool: &SqlitePool,
    start: &str,
    end: &str,
) -> sqlx::Result<u64> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE transaksi SET sesi_id = NULL WHERE sesi_id IN ( \
         SELECT id FROM sesi WHERE is_blackout_suspect = 1 AND is_blackout_resolved = 1 \
         AND mulai_pada >= ? AND mulai_pada < ?)",
    )
    .bind(start)
    .bind(end)
    .execute(&mut *tx)
    .await?;
    let res = sqlx::query(
        "DELETE FROM sesi WHERE is_blackout_suspect = 1 AND is_blackout_resolved = 1 \
         AND mulai_pada >= ? AND mulai_pada < ?",
    )
    .bind(start)
    .bind(end)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(res.rows_affected())
}

pub async fn count_by_date(pool: &SqlitePool, tanggal: &str, tz_name: &str) -> sqlx::Result<i64> {
    let Some((start, end)) = crate::utils::time::day_range_utc_str(tanggal, tz_name) else {
        return Ok(0);
    };
    sqlx::query_scalar("SELECT COUNT(*) FROM sesi WHERE mulai_pada >= ? AND mulai_pada < ?")
        .bind(start)
        .bind(end)
        .fetch_one(pool)
        .await
}

pub async fn distinct_tanggal(pool: &SqlitePool, tz_name: &str) -> sqlx::Result<Vec<String>> {
    let mod_str = crate::utils::time::sqlite_tz_modifier(tz_name);
    sqlx::query_scalar(
        "SELECT DISTINCT t FROM (\
            SELECT date(mulai_pada, ?) AS t FROM sesi WHERE mulai_pada IS NOT NULL\
            UNION\
            SELECT date(dibuat_pada, ?) AS t FROM transaksi WHERE dibuat_pada IS NOT NULL\
            UNION\
            SELECT date(tanggal, ?) AS t FROM transaksi_menu WHERE tanggal IS NOT NULL\
        ) WHERE t IS NOT NULL ORDER BY t DESC",
    )
    .bind(&mod_str)
    .bind(&mod_str)
    .bind(&mod_str)
    .fetch_all(pool)
    .await
}

pub async fn delete_history(pool: &SqlitePool) -> sqlx::Result<u64> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE transaksi SET sesi_id = NULL WHERE sesi_id IN (SELECT id FROM sesi WHERE status != 'aktif')",
    )
    .execute(&mut *tx)
    .await?;
    let res = sqlx::query("DELETE FROM sesi WHERE status != 'aktif'")
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(res.rows_affected())
}

pub async fn delete_history_by_date(
    pool: &SqlitePool,
    tanggal: &str,
    tz_name: &str,
) -> sqlx::Result<u64> {
    let Some((start, end)) = crate::utils::time::day_range_utc_str(tanggal, tz_name) else {
        return Ok(0);
    };
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE transaksi SET sesi_id = NULL WHERE sesi_id IN ( \
         SELECT id FROM sesi WHERE status != 'aktif' AND mulai_pada >= ? AND mulai_pada < ?)",
    )
    .bind(&start)
    .bind(&end)
    .execute(&mut *tx)
    .await?;
    let res = sqlx::query(
        "DELETE FROM sesi WHERE status != 'aktif' AND mulai_pada >= ? AND mulai_pada < ?",
    )
    .bind(start)
    .bind(end)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(res.rows_affected())
}
