use std::collections::{HashMap, HashSet};

use sqlx::SqlitePool;

use crate::models::tournament::Match;
use crate::repositories::tournament as repo;

use super::helpers::now_db;
use super::standings::standings;

/// Ronde Swiss berikutnya: tim dengan rekor mirip dipasangkan, hindari ulangan.
pub(crate) async fn pair_swiss(
    pool: &SqlitePool,
    tahap_id: i64,
    round: i64,
    bo: i64,
) -> sqlx::Result<()> {
    let stage = repo::get_stage(pool, tahap_id)
        .await?
        .ok_or(sqlx::Error::RowNotFound)?;
    let mut daftar = standings(pool, tahap_id).await?;

    let mut bye: Option<i64> = None;
    if daftar.len() % 2 != 0 {
        let calon = daftar
            .iter()
            .rev()
            .find(|v| v["byes"].as_i64().unwrap_or(0) == 0);
        if let Some(v) = calon {
            bye = v["id"].as_i64();
            let id = bye;
            daftar.retain(|x| x["id"].as_i64() != id);
        } else if let Some(last) = daftar.pop() {
            bye = last["id"].as_i64();
        }
    }

    let mut pasangan: Vec<(i64, i64)> = Vec::new();
    let mut terpakai: HashSet<i64> = HashSet::new();
    let ids: Vec<i64> = daftar.iter().filter_map(|v| v["id"].as_i64()).collect();
    let lawan: HashMap<i64, HashSet<i64>> = daftar
        .iter()
        .filter_map(|v| {
            let id = v["id"].as_i64()?;
            let himpunan = v["played_against"]
                .as_array()
                .map(|a| a.iter().filter_map(|x| x.as_i64()).collect())
                .unwrap_or_default();
            Some((id, himpunan))
        })
        .collect();

    for (i, &t1) in ids.iter().enumerate() {
        if terpakai.contains(&t1) {
            continue;
        }
        let mut lawan_terpilih = ids
            .iter()
            .skip(i + 1)
            .find(|t2| !terpakai.contains(t2) && !lawan.get(&t1).is_some_and(|l| l.contains(t2)))
            .copied();
        if lawan_terpilih.is_none() {
            lawan_terpilih = ids
                .iter()
                .skip(i + 1)
                .find(|t2| !terpakai.contains(t2))
                .copied();
        }
        match lawan_terpilih {
            Some(t2) => {
                terpakai.insert(t1);
                terpakai.insert(t2);
                pasangan.push((t1, t2));
            }
            None => {
                // Sisa ganjil di dalam daftar: cari lawan pertama yang belum terpakai.
                if let Some(t2) = ids.iter().find(|t2| !terpakai.contains(*t2) && **t2 != t1) {
                    terpakai.insert(t1);
                    terpakai.insert(*t2);
                    pasangan.push((t1, *t2));
                }
            }
        }
    }

    let now = now_db();
    let mut nomor = 1i64;
    if let Some(bye_id) = bye {
        let m = Match {
            id: 0,
            turnamen_id: stage.turnamen_id,
            tahap_id,
            round_number: round,
            match_number: nomor,
            tim1_id: Some(bye_id),
            tim2_id: None,
            skor1: Some(1),
            skor2: Some(0),
            pemenang_id: Some(bye_id),
            bo_format: Some(bo),
            next_match_id: None,
        };
        repo::insert_match(pool, &m, &now).await?;
        nomor += 1;
    }
    for (t1, t2) in pasangan {
        let m = Match {
            id: 0,
            turnamen_id: stage.turnamen_id,
            tahap_id,
            round_number: round,
            match_number: nomor,
            tim1_id: Some(t1),
            tim2_id: Some(t2),
            skor1: Some(0),
            skor2: Some(0),
            pemenang_id: None,
            bo_format: Some(bo),
            next_match_id: None,
        };
        repo::insert_match(pool, &m, &now).await?;
        nomor += 1;
    }
    Ok(())
}
