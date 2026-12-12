//! Query tabel `user`.

use crate::models::user::User;
use anyhow::Result;
use sqlx::SqlitePool;

/// Kolom eksplisit supaya `SELECT *` tidak menarik kolom baru tanpa audit.
const KOLOM: &str = "id, username, password_hash, nama_lengkap, role, aktif, dibuat_pada, kuota_main_bulanan, sisa_kuota_menit, terakhir_reset_kuota";

pub async fn get_by_username(pool: &SqlitePool, username: &str) -> Result<Option<User>> {
    Ok(
        sqlx::query_as::<_, User>(&format!(
            "SELECT {KOLOM} FROM user WHERE username = ? AND aktif = 1 LIMIT 1"
        ))
            .bind(username)
            .fetch_optional(pool)
            .await?,
    )
}

pub async fn find_by_username(pool: &SqlitePool, username: &str) -> Result<Option<User>> {
    Ok(
        sqlx::query_as::<_, User>(&format!("SELECT {KOLOM} FROM user WHERE username = ? LIMIT 1"))
            .bind(username)
            .fetch_optional(pool)
            .await?,
    )
}

pub async fn get_by_id(pool: &SqlitePool, id: i64) -> Result<Option<User>> {
    Ok(sqlx::query_as::<_, User>(&format!("SELECT {KOLOM} FROM user WHERE id = ?"))
        .bind(id)
        .fetch_optional(pool)
        .await?)
}

pub async fn get_all(pool: &SqlitePool, aktif_only: bool) -> Result<Vec<User>> {
    let sql = if aktif_only {
        format!("SELECT {KOLOM} FROM user WHERE aktif = 1 ORDER BY id ASC")
    } else {
        format!("SELECT {KOLOM} FROM user ORDER BY id ASC")
    };
    Ok(sqlx::query_as::<_, User>(&sql).fetch_all(pool).await?)
}

pub async fn count_active_admins(pool: &SqlitePool) -> Result<i64> {
    let (count,): (i64,) =
        sqlx::query_as("SELECT COUNT(*) FROM user WHERE role = 'admin' AND aktif = 1")
            .fetch_one(pool)
            .await?;
    Ok(count)
}

pub async fn count_all(pool: &SqlitePool) -> Result<i64> {
    let (count,): (i64,) = sqlx::query_as("SELECT COUNT(*) FROM user")
        .fetch_one(pool)
        .await?;
    Ok(count)
}
