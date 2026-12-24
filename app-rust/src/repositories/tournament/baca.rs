use sqlx::SqlitePool;

use super::common::{KOLOM_M, KOLOM_S, KOLOM_T};
use crate::models::tournament::{Match, Tahap, Tim, Turnamen};

pub async fn get_all(pool: &SqlitePool) -> sqlx::Result<Vec<Turnamen>> {
    sqlx::query_as(&format!("SELECT {KOLOM_T} FROM turnamen ORDER BY id DESC"))
        .fetch_all(pool)
        .await
}

pub async fn get_by_id(pool: &SqlitePool, id: i64) -> sqlx::Result<Option<Turnamen>> {
    sqlx::query_as(&format!("SELECT {KOLOM_T} FROM turnamen WHERE id = ?"))
        .bind(id)
        .fetch_optional(pool)
        .await
}

pub async fn get_by_nama(pool: &SqlitePool, nama: &str) -> sqlx::Result<Option<Turnamen>> {
    sqlx::query_as(&format!("SELECT {KOLOM_T} FROM turnamen WHERE nama = ?"))
        .bind(nama)
        .fetch_optional(pool)
        .await
}

pub async fn stages(pool: &SqlitePool, turnamen_id: i64) -> sqlx::Result<Vec<Tahap>> {
    sqlx::query_as(&format!(
        "SELECT {KOLOM_S} FROM turnamen_tahap WHERE turnamen_id = ? ORDER BY urutan ASC, id ASC"
    ))
    .bind(turnamen_id)
    .fetch_all(pool)
    .await
}

pub async fn stages_all(pool: &SqlitePool) -> sqlx::Result<Vec<Tahap>> {
    sqlx::query_as(&format!(
        "SELECT {KOLOM_S} FROM turnamen_tahap ORDER BY turnamen_id ASC, urutan ASC, id ASC"
    ))
    .fetch_all(pool)
    .await
}

pub async fn team_counts(pool: &SqlitePool) -> sqlx::Result<std::collections::HashMap<i64, i64>> {
    let rows: Vec<(i64, i64)> =
        sqlx::query_as("SELECT turnamen_id, COUNT(*) FROM turnamen_tim GROUP BY turnamen_id")
            .fetch_all(pool)
            .await?;
    Ok(rows.into_iter().collect())
}

pub async fn matches_by_turnamen(pool: &SqlitePool, turnamen_id: i64) -> sqlx::Result<Vec<Match>> {
    sqlx::query_as(&format!(
        "SELECT {KOLOM_M} FROM turnamen_match WHERE turnamen_id = ?
         ORDER BY tahap_id ASC, round_number ASC, match_number ASC"
    ))
    .bind(turnamen_id)
    .fetch_all(pool)
    .await
}

pub async fn get_stage(pool: &SqlitePool, id: i64) -> sqlx::Result<Option<Tahap>> {
    sqlx::query_as(&format!(
        "SELECT {KOLOM_S} FROM turnamen_tahap WHERE id = ?"
    ))
    .bind(id)
    .fetch_optional(pool)
    .await
}

pub async fn teams(pool: &SqlitePool, turnamen_id: i64) -> sqlx::Result<Vec<Tim>> {
    sqlx::query_as(
        "SELECT id, turnamen_id, nama_tim, status_aktif FROM turnamen_tim WHERE turnamen_id = ? ORDER BY id ASC",
    )
    .bind(turnamen_id)
    .fetch_all(pool)
    .await
}

pub async fn teams_by_ids(
    pool: &SqlitePool,
    ids: &[i64],
    turnamen_id: i64,
) -> sqlx::Result<Vec<Tim>> {
    if ids.is_empty() {
        return Ok(Vec::new());
    }
    let daftar = ids
        .iter()
        .map(|v| v.to_string())
        .collect::<Vec<_>>()
        .join(",");
    sqlx::query_as(&format!(
        "SELECT id, turnamen_id, nama_tim, status_aktif FROM turnamen_tim
         WHERE turnamen_id = ? AND id IN ({daftar}) ORDER BY id ASC"
    ))
    .bind(turnamen_id)
    .fetch_all(pool)
    .await
}

pub async fn matches_of_stage(pool: &SqlitePool, tahap_id: i64) -> sqlx::Result<Vec<Match>> {
    sqlx::query_as(&format!(
        "SELECT {KOLOM_M} FROM turnamen_match WHERE tahap_id = ?
         ORDER BY round_number ASC, match_number ASC"
    ))
    .bind(tahap_id)
    .fetch_all(pool)
    .await
}

pub async fn get_match(pool: &SqlitePool, id: i64) -> sqlx::Result<Option<Match>> {
    sqlx::query_as(&format!(
        "SELECT {KOLOM_M} FROM turnamen_match WHERE id = ?"
    ))
    .bind(id)
    .fetch_optional(pool)
    .await
}

/// Peta id tim → nama untuk melengkapi payload match.
pub async fn nama_tim(
    pool: &SqlitePool,
    turnamen_id: i64,
) -> sqlx::Result<std::collections::HashMap<i64, String>> {
    let rows: Vec<(i64, String)> =
        sqlx::query_as("SELECT id, nama_tim FROM turnamen_tim WHERE turnamen_id = ?")
            .bind(turnamen_id)
            .fetch_all(pool)
            .await?;
    Ok(rows.into_iter().collect())
}
