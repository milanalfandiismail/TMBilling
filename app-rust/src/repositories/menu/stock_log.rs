//! Log stok menu (menu_stock_log).

use crate::models::menu::MenuStockLog;
use sqlx::{QueryBuilder, Sqlite, SqlitePool};

pub struct StockLogBaru<'a> {
    pub menu_id: i64,
    pub menu_nama: &'a str,
    pub jumlah_masuk: i64,
    pub stok_sebelum: i64,
    pub stok_sesudah: i64,
    pub operator: &'a str,
    pub catatan: Option<&'a str>,
    pub created_at: &'a str,
}

pub async fn insert_stock_log(pool: &SqlitePool, l: &StockLogBaru<'_>) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO menu_stock_log (menu_id, menu_nama, tipe, jumlah_masuk, stok_sebelum, stok_sesudah, operator, catatan, created_at) \
         VALUES (?, ?, 'RESTOCK', ?, ?, ?, ?, ?, ?)",
    )
    .bind(l.menu_id)
    .bind(l.menu_nama)
    .bind(l.jumlah_masuk)
    .bind(l.stok_sebelum)
    .bind(l.stok_sesudah)
    .bind(l.operator)
    .bind(l.catatan)
    .bind(l.created_at)
    .execute(pool)
    .await?;
    Ok(())
}

pub struct FilterLog<'a> {
    pub start: Option<&'a str>,
    pub end: Option<&'a str>,
    pub menu_id: Option<i64>,
    pub operator: Option<&'a str>,
    pub search: Option<&'a str>,
}

const KOLOM_LOG: &str = "id, menu_id, menu_nama, tipe, jumlah_masuk, stok_sebelum, stok_sesudah, operator, catatan, created_at";

fn where_log<'a>(q: &mut QueryBuilder<'a, Sqlite>, f: &FilterLog<'a>) {
    q.push(" WHERE 1 = 1");
    if let (Some(start), Some(end)) = (f.start, f.end) {
        q.push(" AND created_at >= ").push_bind(start.to_string());
        q.push(" AND created_at < ").push_bind(end.to_string());
    }
    if let Some(menu_id) = f.menu_id {
        q.push(" AND menu_id = ").push_bind(menu_id);
    }
    if let Some(op) = f.operator {
        q.push(" AND operator = ").push_bind(op.to_string());
    }
    if let Some(s) = f.search {
        let like = format!("%{s}%");
        q.push(" AND (menu_nama LIKE ")
            .push_bind(like.clone())
            .push(" OR catatan LIKE ")
            .push_bind(like.clone())
            .push(" OR operator LIKE ")
            .push_bind(like)
            .push(")");
    }
}

pub async fn stock_logs_page(
    pool: &SqlitePool,
    f: &FilterLog<'_>,
    page: i64,
    per_page: i64,
) -> Result<(Vec<MenuStockLog>, i64), sqlx::Error> {
    let mut count = QueryBuilder::<Sqlite>::new("SELECT COUNT(*) FROM menu_stock_log");
    where_log(&mut count, f);
    let total: i64 = count.build_query_scalar().fetch_one(pool).await?;

    let mut q = QueryBuilder::<Sqlite>::new(format!("SELECT {KOLOM_LOG} FROM menu_stock_log"));
    where_log(&mut q, f);
    q.push(" ORDER BY created_at DESC, id DESC LIMIT ")
        .push_bind(per_page)
        .push(" OFFSET ")
        .push_bind((page - 1) * per_page);
    let rows = q.build_query_as::<MenuStockLog>().fetch_all(pool).await?;
    Ok((rows, total))
}

pub async fn distinct_operators(pool: &SqlitePool) -> Result<Vec<String>, sqlx::Error> {
    let rows: Vec<(String,)> =
        sqlx::query_as("SELECT DISTINCT operator FROM menu_stock_log WHERE operator IS NOT NULL")
            .fetch_all(pool)
            .await?;
    Ok(rows
        .into_iter()
        .map(|r| r.0)
        .filter(|s| !s.trim().is_empty())
        .collect())
}

pub async fn distinct_dates(pool: &SqlitePool) -> Result<Vec<String>, sqlx::Error> {
    let rows: Vec<(Option<String>,)> = sqlx::query_as(
        "SELECT DISTINCT created_at FROM menu_stock_log WHERE created_at IS NOT NULL",
    )
    .fetch_all(pool)
    .await?;
    Ok(rows.into_iter().filter_map(|r| r.0).collect())
}
