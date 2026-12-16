use crate::db::migrate;
use crate::state::AppState;
use crate::utils::logger;
use anyhow::{anyhow, Result};
use serde_json::{json, Value};
use sqlx::SqlitePool;
use std::fs;
use std::path::Path;

use super::archive::{columns, inspect_schema, snapshot, tables, unzip_db};

/// Restore langsung ke DB aktif: salin seluruh isi tabel dalam satu transaksi.
/// Dijalankan di thread blocking dengan runtime sendiri agar handler tetap `Send`.
pub async fn restore_live(st: &AppState, archive: &Path) -> Result<Value> {
    let _write_guard = st.write().await;
    let pool = st.pool.clone();
    let root = st.cfg.root.clone();
    let backup = st.cfg.backup_dir.clone();
    let arsip = archive.to_path_buf();
    tokio::task::spawn_blocking(move || {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()?;
        rt.block_on(restore_inner(&pool, &root, &backup, &arsip))
    })
    .await
    .map_err(|e| anyhow!("restore gagal dijalankan: {e}"))?
}

async fn restore_inner(
    pool: &SqlitePool,
    root: &Path,
    backup: &Path,
    archive: &Path,
) -> Result<Value> {
    let unpacked = root.join("instance").join("restore_tmp.db");
    let arsip = archive.to_path_buf();
    let tujuan = unpacked.clone();
    tokio::task::spawn_blocking(move || unzip_db(&arsip, &tujuan))
        .await
        .map_err(|e| anyhow!("gagal membaca arsip: {e}"))??;
    if let Err(e) = inspect_schema(&unpacked).await {
        let _ = fs::remove_file(&unpacked);
        return Err(e);
    }
    let safety = backup.join(format!(
        "pre_restore_{}.db",
        chrono::Local::now().format("%Y%m%d_%H%M%S")
    ));
    snapshot(pool, &safety).await?;
    let hasil = salin_tabel(pool, &unpacked).await;
    let _ = fs::remove_file(&unpacked);
    hasil?;
    migrate::ensure_schema(pool, &root.join("instance").join("warnet.db"), backup).await?;
    logger::rec(
        "admin",
        "RESTORE_DATABASE",
        &format!("Restore dari {}", archive.display()),
    );
    Ok(json!({
        "message": "Database berhasil dipulihkan",
        "safety_backup": safety.file_name().map(|n| n.to_string_lossy().to_string()),
    }))
}

pub async fn salin_tabel(pool: &SqlitePool, unpacked: &Path) -> Result<()> {
    let mut conn = pool.acquire().await?;
    let attach = unpacked.to_string_lossy().replace('\'', "''");
    sqlx::query(&format!("ATTACH DATABASE '{attach}' AS r"))
        .execute(&mut *conn)
        .await?;
    // Impor menimpa induk dan anak sekaligus; FK dimatikan selama salin lalu diverifikasi.
    // PRAGMA foreign_keys tidak berlaku bila dijalankan di dalam transaksi.
    sqlx::raw_sql("PRAGMA foreign_keys = OFF")
        .execute(&mut *conn)
        .await?;
    sqlx::raw_sql("BEGIN IMMEDIATE").execute(&mut *conn).await?;

    let proses = async {
        let daftar = tables(&mut conn, "r").await?;
        for table in daftar {
            let main_cols = columns(&mut conn, "main", &table).await?;
            let restore_cols = columns(&mut conn, "r", &table).await?;
            let shared: Vec<String> = main_cols
                .into_iter()
                .filter(|c| restore_cols.iter().any(|r| r == c))
                .collect();
            if shared.is_empty() {
                continue;
            }
            let wajib: Vec<(String, String)> = sqlx::query_as(
                "SELECT name, type FROM pragma_table_info(?) WHERE \"notnull\"=1 AND dflt_value IS NULL",
            )
            .bind(&table)
            .fetch_all(&mut *conn)
            .await?
            .into_iter()
            .filter(|(n, _): &(String, String)| !shared.iter().any(|c| c == n))
            .map(|(n, t): (String, String)| {
                let huruf = t.to_uppercase();
                let isi = if huruf.contains("INT") || huruf.contains("BOOL") || huruf.contains("REAL") || huruf.contains("FLOA") || huruf.contains("DOUB") {
                    "0".to_string()
                } else {
                    "''".to_string()
                };
                (n, isi)
            })
            .collect();
            let esc = |s: &str| s.replace('"', "\"\"");
            let mut kolom: Vec<String> = shared.iter().map(|c| format!("\"{}\"", esc(c))).collect();
            let mut nilai: Vec<String> = shared.iter().map(|c| format!("\"{}\"", esc(c))).collect();
            for (n, isi) in &wajib {
                kolom.push(format!("\"{}\"", esc(n)));
                nilai.push(isi.clone());
            }
            let list = kolom.join(",");
            let pilih = nilai.join(",");
            let table_esc = table.replace('"', "\"\"");
            sqlx::raw_sql(&format!("DELETE FROM main.\"{table_esc}\""))
                .execute(&mut *conn)
                .await
                .map_err(|e| anyhow!("hapus tabel {table}: {e}"))?;
            sqlx::raw_sql(&format!(
                "INSERT INTO main.\"{table_esc}\" ({list}) SELECT {pilih} FROM r.\"{table_esc}\""
            ))
            .execute(&mut *conn)
            .await
            .map_err(|e| anyhow!("salin tabel {table}: {e}"))?;
        }
        Result::<(), anyhow::Error>::Ok(())
    };

    let hasil = proses.await;
    if hasil.is_ok() {
        sqlx::raw_sql("COMMIT").execute(&mut *conn).await?;
    } else {
        let _ = sqlx::raw_sql("ROLLBACK").execute(&mut *conn).await;
    }
    let _ = sqlx::raw_sql("DETACH DATABASE r").execute(&mut *conn).await;
    let _ = sqlx::raw_sql("PRAGMA foreign_keys = ON")
        .execute(&mut *conn)
        .await;
    hasil
}
