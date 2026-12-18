//! Stok dan hitungan transaksi menu.

use sqlx::SqlitePool;

pub async fn count_transaksi(pool: &SqlitePool, menu_id: i64) -> Result<i64, sqlx::Error> {
    let row: (i64,) = sqlx::query_as("SELECT COUNT(id) FROM transaksi_menu WHERE menu_id = ?")
        .bind(menu_id)
        .fetch_one(pool)
        .await?;
    Ok(row.0)
}

pub async fn count_transaksi_grouped(
    pool: &SqlitePool,
) -> Result<std::collections::HashMap<i64, i64>, sqlx::Error> {
    let rows: Vec<(Option<i64>, i64)> =
        sqlx::query_as("SELECT menu_id, COUNT(id) FROM transaksi_menu GROUP BY menu_id")
            .fetch_all(pool)
            .await?;
    Ok(rows
        .into_iter()
        .filter_map(|(id, total)| id.map(|id| (id, total)))
        .collect())
}

pub async fn delete_transaksi_by_menu(pool: &SqlitePool, menu_id: i64) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM transaksi_menu WHERE menu_id = ?")
        .bind(menu_id)
        .execute(pool)
        .await?;
    Ok(())
}

/// Kembalikan false bila stok terbatas tidak cukup (stok < 0 = unlimited, ditangani pemanggil).
pub async fn decrement_stok_if_available(
    pool: &SqlitePool,
    id: i64,
    jumlah: i64,
) -> Result<bool, sqlx::Error> {
    let res = sqlx::query("UPDATE menu_item SET stok = CASE WHEN stok < 0 THEN stok ELSE stok - ? END WHERE id = ? AND (stok < 0 OR stok >= ?)")
        .bind(jumlah)
        .bind(id)
        .bind(jumlah)
        .execute(pool)
        .await?;
    Ok(res.rows_affected() > 0)
}

/// Varian untuk transaksi SQLite aktif.
pub async fn decrement_stok_if_available_tx(
    conn: &mut sqlx::SqliteConnection,
    id: i64,
    jumlah: i64,
) -> Result<bool, sqlx::Error> {
    let res = sqlx::query("UPDATE menu_item SET stok = CASE WHEN stok < 0 THEN stok ELSE stok - ? END WHERE id = ? AND (stok < 0 OR stok >= ?)")
        .bind(jumlah)
        .bind(id)
        .bind(jumlah)
        .execute(conn)
        .await?;
    Ok(res.rows_affected() > 0)
}

pub async fn max_nota_seq(pool: &SqlitePool, date_str: &str) -> Result<i64, sqlx::Error> {
    let prefix = format!("TMM-{date_str}-");
    let len = prefix.chars().count() as i64;
    let row: (Option<i64>,) = sqlx::query_as(
        "SELECT MAX(CAST(substr(no_nota, ?) AS INTEGER)) FROM transaksi_menu WHERE no_nota LIKE ?",
    )
    .bind(len + 1)
    .bind(format!("{prefix}%"))
    .fetch_one(pool)
    .await?;
    Ok(row.0.unwrap_or(0))
}
