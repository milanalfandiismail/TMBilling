use crate::db::migrate;
use anyhow::{Context, Result};
use serde_json::{json, Value};
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::SqlitePool;
use std::fs;
use std::path::Path;

pub(super) async fn buka(path: &Path) -> Result<SqlitePool> {
    let opts = SqliteConnectOptions::new().filename(path).read_only(true);
    SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(opts)
        .await
        .context("berkas bukan database SQLite yang valid")
}

pub(super) async fn daftar_tabel(pool: &SqlitePool) -> Result<Vec<String>> {
    Ok(sqlx::query_scalar(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'alembic_version'",
    )
    .fetch_all(pool)
    .await?)
}

pub(super) async fn hitung_baris(pool: &SqlitePool, tabel: &[String]) -> Result<i64> {
    let mut total = 0;
    for t in ["member", "pc", "sesi", "transaksi", "user", "grup", "paket"] {
        if !tabel.iter().any(|n| n == t) {
            continue;
        }
        let n: i64 = sqlx::query_scalar(&format!("SELECT COUNT(*) FROM \"{t}\""))
            .fetch_one(pool)
            .await?;
        total += n;
    }
    Ok(total)
}

async fn duplikat(pool: &SqlitePool, kolom: &str) -> Result<i64> {
    Ok(sqlx::query_scalar(&format!(
        "SELECT COUNT(*) FROM (SELECT {kolom} FROM sesi WHERE status='aktif' AND {kolom} IS NOT NULL GROUP BY {kolom} HAVING COUNT(*)>1)"
    ))
    .fetch_one(pool)
    .await?)
}

pub async fn inspect(path: &Path) -> Result<Value> {
    let pool = buka(path).await?;
    let tabel = daftar_tabel(&pool).await?;
    let head = migrate::head_spec()?;
    let (mut missing_tables, mut missing_columns) = (Vec::new(), Vec::new());
    for (nama, kolom) in &head.tables {
        if !tabel.iter().any(|t| t == nama) {
            missing_tables.push(nama.clone());
            continue;
        }
        let ada: Vec<String> =
            sqlx::query_scalar(&format!("SELECT name FROM pragma_table_info('{nama}')"))
                .fetch_all(&pool)
                .await?;
        for c in kolom {
            if !ada.iter().any(|a| a == c) {
                missing_columns.push(format!("{nama}.{c}"));
            }
        }
    }
    let index: Vec<String> = sqlx::query_scalar(
        "SELECT name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%'",
    )
    .fetch_all(&pool)
    .await?;
    let missing_indexes: Vec<String> = head
        .indexes
        .into_iter()
        .filter(|i| !index.iter().any(|n| n == i))
        .collect();
    let ada_alembic: Option<String> = sqlx::query_scalar(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='alembic_version'",
    )
    .fetch_optional(&pool)
    .await?;
    let python_revision: Option<String> = if ada_alembic.is_some() {
        sqlx::query_scalar("SELECT version_num FROM alembic_version LIMIT 1")
            .fetch_optional(&pool)
            .await?
    } else {
        None
    };
    let rows = hitung_baris(&pool, &tabel).await?;
    let (dup_pc, dup_member) = if tabel.iter().any(|t| t == "sesi") {
        (
            duplikat(&pool, "pc_id").await?,
            duplikat(&pool, "member_id").await?,
        )
    } else {
        (0, 0)
    };
    let ukuran = fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    pool.close().await;
    Ok(json!({
        "tables": tabel.len(),
        "missing_tables": missing_tables,
        "missing_columns": missing_columns,
        "missing_indexes": missing_indexes,
        "python_revision": python_revision,
        "size_bytes": ukuran,
        "rows": rows,
        "duplikat_sesi_pc": dup_pc,
        "duplikat_sesi_member": dup_member,
        "wal_disertakan": path.with_file_name("upload.db-wal").exists(),
    }))
}
