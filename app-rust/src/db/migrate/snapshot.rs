use anyhow::{Context, Result};
use sqlx::SqlitePool;
use std::path::{Path, PathBuf};

/// Snapshot Online Backup API: `VACUUM INTO` menyalin isi termasuk `-wal`.
pub(super) async fn snapshot(
    pool: &SqlitePool,
    db_path: &Path,
    backup_dir: &Path,
) -> Result<PathBuf> {
    std::fs::create_dir_all(backup_dir)?;
    let stamp = chrono::Local::now().format("%Y%m%d_%H%M%S");
    let dest = backup_dir.join(format!("pre-rust-{stamp}.db"));
    if dest.exists() {
        std::fs::remove_file(&dest)?;
    }
    let escaped = dest.display().to_string().replace('\'', "''");
    sqlx::query(&format!("VACUUM INTO '{escaped}'"))
        .execute(pool)
        .await
        .with_context(|| format!("snapshot database ke {}", dest.display()))?;
    let src_len = std::fs::metadata(db_path).map(|m| m.len()).unwrap_or(0);
    let dest_len = std::fs::metadata(&dest).map(|m| m.len()).unwrap_or(0);
    anyhow::ensure!(
        dest_len > 0 && dest_len >= src_len / 2,
        "snapshot database tidak lengkap"
    );
    Ok(dest)
}
