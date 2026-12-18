use std::collections::{HashMap, HashSet};

use serde_json::{json, Value};
use sqlx::SqlitePool;

use crate::repositories::tournament as repo;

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
