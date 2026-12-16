use super::introspect::{column_names, index_names, table_names};
use super::schema::{self, Index};
use super::script::exec_script;
use super::snapshot::snapshot;
use super::stamp::stamp;
use super::{Report, HEAD_SQL};
use anyhow::{Context, Result};
use sqlx::SqlitePool;
use std::path::Path;

/// Pastikan database berada di skema head. DB lama di-snapshot dulu bila ada
/// perubahan yang perlu ditulis.
pub async fn ensure_schema(pool: &SqlitePool, db_path: &Path, backup_dir: &Path) -> Result<Report> {
    let head = schema::parse_head().context("skema head JSON rusak")?;
    let existing = table_names(pool).await?;
    let mut report = Report::default();

    if existing.is_empty() {
        let mut tx = pool.begin().await?;
        exec_script(&mut tx, HEAD_SQL)
            .await
            .context("membuat skema head awal")?;
        stamp(&mut tx).await?;
        tx.commit().await?;
        report.fresh = true;
        report.created_tables = head.tables.len();
        report.created_indexes = head.indexes.len();
        return Ok(report);
    }

    // Hitung dulu, baru snapshot: startup tanpa perubahan tidak menulis apa pun.
    let mut missing_tables = Vec::new();
    let mut missing_columns = Vec::new();
    for table in &head.tables {
        if !existing.iter().any(|n| n == &table.name) {
            missing_tables.push(table);
            continue;
        }
        let present = column_names(pool, &table.name).await?;
        for col in &table.columns {
            if !present.iter().any(|n| n == &col.name) {
                missing_columns.push((&table.name, col));
            }
        }
    }
    let present_indexes = index_names(pool).await?;
    let missing_indexes: Vec<&Index> = head
        .indexes
        .iter()
        .filter(|i| !present_indexes.iter().any(|n| n == &i.name))
        .collect();

    if missing_tables.is_empty() && missing_columns.is_empty() && missing_indexes.is_empty() {
        let mut tx = pool.begin().await?;
        stamp(&mut tx).await?;
        tx.commit().await?;
        return Ok(report);
    }

    if db_path.exists() {
        report.snapshot = Some(snapshot(pool, db_path, backup_dir).await?);
    }

    let mut tx = pool.begin().await?;
    for table in &missing_tables {
        exec_script(&mut tx, &table.create_sql)
            .await
            .with_context(|| format!("membuat tabel {}", table.name))?;
        report.created_tables += 1;
    }
    for (table, col) in &missing_columns {
        let mut ddl = format!(
            "ALTER TABLE \"{table}\" ADD COLUMN \"{}\" {}",
            col.name, col.ty
        );
        if let Some(default) = &col.default {
            ddl.push_str(&format!(" DEFAULT {default}"));
        }
        sqlx::query(&ddl)
            .execute(&mut *tx)
            .await
            .with_context(|| format!("menambah kolom {table}.{}", col.name))?;
        report.added_columns += 1;
    }
    for index in &missing_indexes {
        exec_script(&mut tx, &index.sql)
            .await
            .with_context(|| format!("membuat index {}", index.name))?;
        report.created_indexes += 1;
    }
    stamp(&mut tx).await?;
    tx.commit().await?;
    Ok(report)
}
