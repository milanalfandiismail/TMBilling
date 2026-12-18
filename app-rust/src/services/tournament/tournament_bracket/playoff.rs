use sqlx::SqlitePool;

use crate::models::tournament::Match;
use crate::repositories::tournament as repo;

use super::helpers::{advance, now_db};

/// Bracket playoff digenerate dari babak final mundur ke babak awal.
pub(crate) async fn generate_bracket(
    pool: &SqlitePool,
    turnamen_id: i64,
    tahap_id: i64,
    teams: &[i64],
    bo: i64,
) -> sqlx::Result<()> {
    let t = teams.len();
    if t < 2 {
        return Ok(());
    }
    let mut n = 2usize;
    while n < t {
        n *= 2;
    }
    let rounds = (n as f64).log2() as i64;
    let now = now_db();
    let mut next_round: Vec<i64> = Vec::new();

    for r in (1..=rounds).rev() {
        let jumlah = 2usize.pow((rounds - r) as u32);
        let mut current: Vec<i64> = Vec::new();
        for i in 0..jumlah {
            let next_id = if r < rounds {
                next_round.get(i / 2).copied()
            } else {
                None
            };
            let m = Match {
                id: 0,
                turnamen_id,
                tahap_id,
                round_number: r,
                match_number: (i + 1) as i64,
                tim1_id: None,
                tim2_id: None,
                skor1: Some(0),
                skor2: Some(0),
                pemenang_id: None,
                bo_format: Some(bo),
                next_match_id: next_id,
            };
            current.push(repo::insert_match(pool, &m, &now).await?);
        }
        next_round = current;
    }

    for (i, &match_id) in next_round.iter().enumerate() {
        let tim1 = teams.get(2 * i).copied();
        let tim2 = teams.get(2 * i + 1).copied();
        if let Some(t1) = tim1 {
            sqlx::query("UPDATE turnamen_match SET tim1_id = ? WHERE id = ?")
                .bind(t1)
                .bind(match_id)
                .execute(pool)
                .await?;
        }
        if let Some(t2) = tim2 {
            sqlx::query("UPDATE turnamen_match SET tim2_id = ? WHERE id = ?")
                .bind(t2)
                .bind(match_id)
                .execute(pool)
                .await?;
        }
        // Bye: tim tunggal langsung menang dan maju.
        if let (Some(t1), None) = (tim1, tim2) {
            sqlx::query(
                "UPDATE turnamen_match SET skor1 = 1, skor2 = 0, pemenang_id = ? WHERE id = ?",
            )
            .bind(t1)
            .bind(match_id)
            .execute(pool)
            .await?;
            if let Some(m) = repo::get_match(pool, match_id).await? {
                advance(pool, &m, t1).await?;
            }
        }
    }
    Ok(())
}
