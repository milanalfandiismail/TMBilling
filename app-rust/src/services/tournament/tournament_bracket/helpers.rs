use sqlx::SqlitePool;

use crate::models::tournament::Match;
use crate::repositories::tournament as repo;
use crate::utils::time;

pub(crate) fn salah(pesan: impl Into<String>) -> (u16, String) {
    (400, pesan.into())
}

pub(crate) fn now_db() -> String {
    time::db_str(time::now_db())
}

/// Pemenang maju ke slot `match_number % 2` pada `next_match_id`.
pub(crate) async fn advance(pool: &SqlitePool, m: &Match, winner: i64) -> sqlx::Result<()> {
    if let Some(next) = m.next_match_id {
        repo::set_slot(pool, next, m.match_number, winner).await?;
    }
    Ok(())
}

pub(crate) fn acak(mut urutan: Vec<i64>) -> Vec<i64> {
    // Fisher-Yates dengan entropy dari waktu; cukup untuk undian tim.
    let mut seed = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos() as u64)
        .unwrap_or(1);
    for i in (1..urutan.len()).rev() {
        seed = seed
            .wrapping_mul(6364136223846793005)
            .wrapping_add(1442695040888963407);
        let j = (seed >> 33) as usize % (i + 1);
        urutan.swap(i, j);
    }
    urutan
}
