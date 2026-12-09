//! Logika bracket Playoffs (single elimination) dan Swiss matchmaking.

use std::collections::{HashMap, HashSet};

use serde_json::{json, Value};
use sqlx::SqlitePool;

use crate::models::tournament::Match;
use crate::repositories::tournament as repo;
use crate::state::AppState;
use crate::utils::time;

pub type Hasil<T> = Result<T, (u16, String)>;


pub(super) fn salah(pesan: impl Into<String>) -> (u16, String) {
    (400, pesan.into())
}

pub(super) fn now_db() -> String {
    time::db_str(time::now_db())
}

/// Pemenang maju ke slot `match_number % 2` pada `next_match_id`.
pub(super) async fn advance(pool: &SqlitePool, m: &Match, winner: i64) -> sqlx::Result<()> {
    if let Some(next) = m.next_match_id {
        repo::set_slot(pool, next, m.match_number, winner).await?;
    }
    Ok(())
}

/// Bracket playoff digenerate dari babak final mundur ke babak awal.
pub(super) async fn generate_bracket(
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

/// Klasemen Swiss: menang/kalah/bye dan lawan yang sudah dihadapi.
pub async fn standings(pool: &SqlitePool, tahap_id: i64) -> sqlx::Result<Vec<Value>> {
    let stage = match repo::get_stage(pool, tahap_id).await? {
        Some(s) => s,
        None => return Ok(Vec::new()),
    };
    let teams = repo::teams(pool, stage.turnamen_id).await?;
    let mut peta: HashMap<i64, (String, i64, i64, i64, HashSet<i64>)> = teams
        .into_iter()
        .map(|t| (t.id, (t.nama_tim, 0, 0, 0, HashSet::new())))
        .collect();

    for m in repo::matches_of_stage(pool, tahap_id).await? {
        let Some(pemenang) = m.pemenang_id else {
            continue;
        };
        match (m.tim1_id, m.tim2_id) {
            (Some(t1), Some(t2)) => {
                if let Some(e) = peta.get_mut(&t1) {
                    e.4.insert(t2);
                    if pemenang == t1 {
                        e.1 += 1;
                    } else {
                        e.2 += 1;
                    }
                }
                if let Some(e) = peta.get_mut(&t2) {
                    e.4.insert(t1);
                    if pemenang == t2 {
                        e.1 += 1;
                    } else {
                        e.2 += 1;
                    }
                }
            }
            (Some(t1), None) => {
                if let Some(e) = peta.get_mut(&t1) {
                    e.1 += 1;
                    e.3 += 1;
                }
            }
            _ => {}
        }
    }

    let mut daftar: Vec<Value> = peta
        .into_iter()
        .map(|(id, (nama, wins, losses, byes, lawan))| {
            json!({
                "id": id,
                "nama_tim": nama,
                "wins": wins,
                "losses": losses,
                "byes": byes,
                "played_against": lawan.into_iter().collect::<Vec<_>>(),
            })
        })
        .collect();
    daftar.sort_by(|a, b| {
        let wa = a["wins"].as_i64().unwrap_or(0);
        let wb = b["wins"].as_i64().unwrap_or(0);
        let la = a["losses"].as_i64().unwrap_or(0);
        let lb = b["losses"].as_i64().unwrap_or(0);
        wb.cmp(&wa).then(la.cmp(&lb))
    });
    Ok(daftar)
}

pub(super) fn acak(mut urutan: Vec<i64>) -> Vec<i64> {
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

/// Ronde Swiss berikutnya: tim dengan rekor mirip dipasangkan, hindari ulangan.
pub(super) async fn pair_swiss(pool: &SqlitePool, tahap_id: i64, round: i64, bo: i64) -> sqlx::Result<()> {
    let stage = repo::get_stage(pool, tahap_id).await?.ok_or(sqlx::Error::RowNotFound)?;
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

