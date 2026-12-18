use crate::state::AppState;
use anyhow::{anyhow, Context, Result};
use sqlx::SqlitePool;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};

const CORE_TABLES: [&str; 4] = ["grup", "pc", "sesi", "transaksi"];

pub fn dir(st: &AppState) -> PathBuf {
    let d = st.cfg.backup_dir.clone();
    let _ = fs::create_dir_all(&d);
    d
}

pub async fn snapshot(pool: &SqlitePool, dest: &Path) -> Result<()> {
    let _ = fs::remove_file(dest);
    let path = dest.to_string_lossy().replace('\'', "''");
    sqlx::query(&format!("VACUUM INTO '{path}'"))
        .execute(pool)
        .await
        .context("snapshot database gagal")?;
    Ok(())
}

pub fn zip_db(src: &Path, dest: &Path) -> Result<()> {
    let out_file = fs::File::create(dest)?;
    let mut zip = zip::ZipWriter::new(out_file);
    let opt: zip::write::SimpleFileOptions = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated);
    zip.start_file("warnet.db", opt)?;
    let mut src_file = fs::File::open(src)?;
    std::io::copy(&mut src_file, &mut zip)?;
    zip.finish()?;
    Ok(())
}

pub fn unzip_db(archive: &Path, out: &Path) -> Result<()> {
    const MAX_UNPACKED_SIZE: u64 = 2 * 1024 * 1024 * 1024; // 2 GB safety limit
    let file = fs::File::open(archive)?;
    let mut zip = zip::ZipArchive::new(file)?;
    let name = (0..zip.len())
        .filter_map(|i| zip.by_index(i).ok().map(|f| f.name().to_string()))
        .find(|n| n.ends_with(".db"))
        .ok_or_else(|| anyhow!("Arsip tidak berisi database TMBilling"))?;
    let mut entry = zip.by_name(&name)?;
    let mut out_file = fs::File::create(out)?;
    let mut limited = (&mut entry).take(MAX_UNPACKED_SIZE + 1);
    let copied = std::io::copy(&mut limited, &mut out_file)?;
    if copied > MAX_UNPACKED_SIZE {
        let _ = fs::remove_file(out);
        return Err(anyhow!("Ukuran berkas database melebihi batas aman 2GB"));
    }
    Ok(())
}

/// Tolak arsip SQLite valid tapi bukan database TMBilling.
pub async fn inspect_schema(path: &Path) -> Result<()> {
    let pool = SqlitePool::connect(&format!("sqlite://{}", path.to_string_lossy()))
        .await
        .context("arsip bukan database SQLite")?;
    let mut found = 0;
    for t in CORE_TABLES {
        let row: Option<(i64,)> =
            sqlx::query_as("SELECT 1 FROM sqlite_master WHERE type=? AND name=?")
                .bind("table")
                .bind(t)
                .fetch_optional(&pool)
                .await?;
        if row.is_some() {
            found += 1;
        }
    }
    pool.close().await;
    if found < CORE_TABLES.len() {
        return Err(anyhow!("Arsip bukan database TMBilling yang valid"));
    }
    Ok(())
}

pub(super) async fn columns(
    conn: &mut sqlx::SqliteConnection,
    schema: &str,
    table: &str,
) -> Result<Vec<String>> {
    let rows: Vec<(String,)> = sqlx::query_as(&format!(
        "SELECT name FROM pragma_table_info('{table}', '{schema}')"
    ))
    .fetch_all(&mut *conn)
    .await?;
    Ok(rows.into_iter().map(|r| r.0).collect())
}

pub(super) async fn tables(conn: &mut sqlx::SqliteConnection, schema: &str) -> Result<Vec<String>> {
    let rows: Vec<(String,)> = sqlx::query_as(&format!(
        "SELECT name FROM {schema}.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'alembic_version'"
    ))
    .fetch_all(&mut *conn)
    .await?;
    Ok(rows.into_iter().map(|r| r.0).collect())
}
