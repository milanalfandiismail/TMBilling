use crate::models::tournament::Match;
use crate::repositories::tournament as repo;

use super::tournament_bracket::acak;
use super::{galat, Hasil};

pub(super) async fn susun_stage(
    pool: &sqlx::SqlitePool,
    t_id: i64,
    jalur: &str,
    bo: i64,
    ids: &[i64],
    now: &str,
) -> Hasil<()> {
    if jalur == "multi" {
        let _ = repo::insert_stage(pool, t_id, "Group Stage (Swiss)", "swiss", 1, "aktif", now)
            .await
            .map_err(galat)?;
        repo::insert_stage(
            pool,
            t_id,
            "Playoffs",
            "single_elimination",
            2,
            "draft",
            now,
        )
        .await
        .map_err(galat)?;
    } else {
        repo::insert_stage(pool, t_id, "Swiss Stage", "swiss", 1, "aktif", now)
            .await
            .map_err(galat)?;
    }
    let acak_ids = acak(ids.to_vec());
    // Ronde 1: undian acak; bye diberikan bila jumlah tim ganjil.
    let mut nomor = 1i64;
    let mut sisa = acak_ids;
    let stage_id: i64 =
        sqlx::query_scalar("SELECT id FROM turnamen_tahap WHERE turnamen_id = ? AND urutan = 1")
            .bind(t_id)
            .fetch_one(pool)
            .await
            .map_err(galat)?;
    if !sisa.len().is_multiple_of(2) {
        if let Some(bye) = sisa.pop() {
            let m = Match {
                id: 0,
                turnamen_id: t_id,
                tahap_id: stage_id,
                round_number: 1,
                match_number: nomor,
                tim1_id: Some(bye),
                tim2_id: None,
                skor1: Some(1),
                skor2: Some(0),
                pemenang_id: Some(bye),
                bo_format: Some(bo),
                next_match_id: None,
            };
            repo::insert_match(pool, &m, now).await.map_err(galat)?;
            nomor += 1;
        }
    }
    let mut i = 0;
    while i + 1 < sisa.len() {
        let m = Match {
            id: 0,
            turnamen_id: t_id,
            tahap_id: stage_id,
            round_number: 1,
            match_number: nomor,
            tim1_id: Some(sisa[i]),
            tim2_id: Some(sisa[i + 1]),
            skor1: Some(0),
            skor2: Some(0),
            pemenang_id: None,
            bo_format: Some(bo),
            next_match_id: None,
        };
        repo::insert_match(pool, &m, now).await.map_err(galat)?;
        nomor += 1;
        i += 2;
    }
    Ok(())
}
