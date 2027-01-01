use std::collections::HashMap;

use serde_json::{json, Value};

use crate::repositories::tournament as repo;
use crate::state::AppState;

use super::tournament_bracket::standings;
use super::{galat, Hasil};

pub async fn list(st: &AppState) -> Hasil<Value> {
    let tz_str = crate::services::settings::settings_service::active_timezone(st).await;
    let tz = &tz_str;
    let semua = repo::get_all(&st.pool).await.map_err(galat)?;
    let semua_tahap = repo::stages_all(&st.pool).await.map_err(galat)?;
    let jumlah_tim = repo::team_counts(&st.pool).await.map_err(galat)?;
    let mut peta_tahap: HashMap<i64, Vec<_>> = HashMap::new();
    for s in semua_tahap {
        peta_tahap.entry(s.turnamen_id).or_default().push(s);
    }
    let mut hasil = Vec::new();
    for t in semua {
        let stages = peta_tahap.remove(&t.id).unwrap_or_default();
        let tim_ada = jumlah_tim.get(&t.id).copied().unwrap_or(0);
        let mut nilai = t.to_json(stages.clone(), tim_ada as usize, tz);
        if let Some(obj) = nilai.as_object_mut() {
            obj.insert(
                "stages".into(),
                Value::Array(stages.iter().map(|s| s.to_json(tz)).collect()),
            );
        }
        hasil.push(nilai);
    }
    Ok(json!({ "tournaments": hasil }))
}

pub async fn detail(st: &AppState, id: i64) -> Hasil<Value> {
    let tz_str = crate::services::settings::settings_service::active_timezone(st).await;
    let tz = &tz_str;
    let t = repo::get_by_id(&st.pool, id)
        .await
        .map_err(galat)?
        .ok_or_else(|| (404, "Turnamen tidak ditemukan".to_string()))?;
    let stages = repo::stages(&st.pool, t.id).await.map_err(galat)?;
    let tim = repo::teams(&st.pool, t.id).await.map_err(galat)?;
    let nama = repo::nama_tim(&st.pool, t.id).await.map_err(galat)?;
    let semua_match = repo::matches_by_turnamen(&st.pool, t.id)
        .await
        .map_err(galat)?;
    let mut peta_match: HashMap<i64, Vec<crate::models::tournament::Match>> = HashMap::new();
    for m in semua_match {
        peta_match.entry(m.tahap_id).or_default().push(m);
    }

    let mut matches = serde_json::Map::new();
    let mut klasemen = serde_json::Map::new();
    for s in &stages {
        let daftar = peta_match.remove(&s.id).unwrap_or_default();
        matches.insert(
            s.id.to_string(),
            Value::Array(daftar.iter().map(|m| m.to_json(&nama)).collect()),
        );
        if s.tipe_format == "swiss" {
            klasemen.insert(
                s.id.to_string(),
                Value::Array(standings(&st.pool, s.id).await.map_err(galat)?),
            );
        }
    }

    Ok(json!({
        "tournament": t.to_json(stages.clone(), tim.len(), tz),
        "stages": stages.iter().map(|s| s.to_json(tz)).collect::<Vec<_>>(),
        "teams": tim.iter().map(|x| x.to_json()).collect::<Vec<_>>(),
        "matches": matches,
        "standings": klasemen,
    }))
}
