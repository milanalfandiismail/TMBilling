//! Logika bracket Playoffs (single elimination) dan Swiss matchmaking.

use std::collections::{HashMap, HashSet};

use serde_json::{json, Value};
use sqlx::SqlitePool;

use crate::models::tournament::Match;
use crate::repositories::tournament as repo;
use crate::state::AppState;
use crate::utils::time;

pub type Hasil<T> = Result<T, (u16, String)>;

#[path = "tournament_bracket.rs"]
mod tournament_bracket;
pub use tournament_bracket::standings;
use tournament_bracket::{acak, advance, generate_bracket, now_db, pair_swiss, salah};

pub async fn list(st: &AppState) -> Hasil<Value> {
    let tz_str = crate::services::settings::settings_service::active_timezone(st).await;
    let tz = &tz_str;
    let mut hasil = Vec::new();
    for t in repo::get_all(&st.pool).await.map_err(galat)? {
        let stages = repo::stages(&st.pool, t.id).await.map_err(galat)?;
        let tim = repo::teams(&st.pool, t.id).await.map_err(galat)?;
        let mut nilai = t.to_json(stages.clone(), tim.len(), tz);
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

fn galat(e: sqlx::Error) -> (u16, String) {
    (500, e.to_string())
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

    let mut matches = serde_json::Map::new();
    let mut klasemen = serde_json::Map::new();
    for s in &stages {
        let daftar = repo::matches_of_stage(&st.pool, s.id)
            .await
            .map_err(galat)?;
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

pub async fn create(st: &AppState, data: &Value, operator: &str) -> Hasil<Value> {
    let nama = crate::utils::validators::text_opt(data.get("nama"), 2, 100, "Nama Turnamen", true)
        .map_err(salah)?;
    let deskripsi = crate::utils::validators::text_opt(
        data.get("deskripsi"),
        0,
        500,
        "Deskripsi Turnamen",
        false,
    )
    .map_err(salah)?;
    let jalur = data
        .get("tipe_jalur")
        .and_then(|v| v.as_str())
        .unwrap_or("playoff")
        .to_lowercase();
    if !["playoff", "swiss", "multi"].contains(&jalur.as_str()) {
        return Err(salah("Tipe Format Turnamen tidak valid. Pilihan yang tersedia: playoff, swiss, multi".to_string()));
    }
    let bo = crate::utils::validators::int_opt(data.get("bo_format"), 1, 9, "Format BO")
        .map_err(salah)?;

    let mut tim: Vec<String> = Vec::new();
    if let Some(arr) = data.get("teams").and_then(|v| v.as_array()) {
        for v in arr {
            let mentah = match v {
                Value::String(s) => s.clone(),
                other => other.to_string(),
            };
            let nama_tim = crate::utils::validators::text_opt(
                Some(&Value::String(mentah)),
                1,
                50,
                "Nama Tim",
                false,
            )
            .map_err(salah)?;
            if !nama_tim.is_empty() {
                tim.push(nama_tim);
            }
        }
    }
    if tim.len() < 2 {
        return Err(salah("Minimal harus mendaftarkan 2 tim"));
    }
    let _guard = st.write().await;
    if repo::get_by_nama(&st.pool, &nama)
        .await
        .map_err(galat)?
        .is_some()
    {
        return Err(salah(format!("Turnamen dengan nama '{nama}' sudah ada")));
    }

    let now = now_db();
    let t_id: i64 = sqlx::query_scalar(
        "INSERT INTO turnamen (nama, deskripsi, status, dibuat_pada) VALUES (?, ?, 'aktif', ?) RETURNING id",
    )
    .bind(&nama)
    .bind(&deskripsi)
    .bind(&now)
    .fetch_one(&st.pool)
    .await
    .map_err(galat)?;

    let mut ids = Vec::new();
    for nama_tim in &tim {
        ids.push(
            repo::insert_team(&st.pool, t_id, nama_tim, &now)
                .await
                .map_err(galat)?,
        );
    }

    match jalur.as_str() {
        "playoff" => {
            let stage = repo::insert_stage(
                &st.pool,
                t_id,
                "Playoffs",
                "single_elimination",
                1,
                "aktif",
                &now,
            )
            .await
            .map_err(galat)?;
            generate_bracket(&st.pool, t_id, stage, &ids, bo)
                .await
                .map_err(galat)?;
        }
        "swiss" | "multi" => {
            if jalur == "multi" {
                let _ = repo::insert_stage(
                    &st.pool,
                    t_id,
                    "Group Stage (Swiss)",
                    "swiss",
                    1,
                    "aktif",
                    &now,
                )
                .await
                .map_err(galat)?;
                repo::insert_stage(
                    &st.pool,
                    t_id,
                    "Playoffs",
                    "single_elimination",
                    2,
                    "draft",
                    &now,
                )
                .await
                .map_err(galat)?;
            } else {
                repo::insert_stage(&st.pool, t_id, "Swiss Stage", "swiss", 1, "aktif", &now)
                    .await
                    .map_err(galat)?;
            }
            let acak_ids = acak(ids.clone());
            // Ronde 1: undian acak; bye diberikan bila jumlah tim ganjil.
            let mut nomor = 1i64;
            let mut sisa = acak_ids;
            let stage_id: i64 = sqlx::query_scalar(
                "SELECT id FROM turnamen_tahap WHERE turnamen_id = ? AND urutan = 1",
            )
            .bind(t_id)
            .fetch_one(&st.pool)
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
                repo::insert_match(&st.pool, &m, &now)
                    .await
                    .map_err(galat)?;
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
                repo::insert_match(&st.pool, &m, &now)
                    .await
                    .map_err(galat)?;
                nomor += 1;
                i += 2;
            }
        }
        _ => {}
    }

    crate::utils::logger::audit_json(
        operator,
        "TOURNAMENT_CREATE",
        &format!("Turnamen '{nama}' berhasil dibuat"),
        None,
        "",
        "",
        json!({"nama": nama, "format": jalur, "total_tim": tim.len()}),
    );
    Ok(json!({ "tournament_id": t_id, "nama": nama }))
}

pub async fn update_skor(
    st: &AppState,
    match_id: i64,
    data: &Value,
    operator: &str,
) -> Hasil<Value> {
    let _guard = st.write().await;
    let mut m = repo::get_match(&st.pool, match_id)
        .await
        .map_err(galat)?
        .ok_or_else(|| salah("Match tidak ditemukan"))?;
    if m.pemenang_id.is_some() {
        return Err(salah("Match sudah selesai"));
    }
    let (Some(tim1), Some(tim2)) = (m.tim1_id, m.tim2_id) else {
        return Err(salah("Match belum memiliki kedua tim"));
    };
    let skor1 = crate::utils::validators::int_opt(data.get("skor1"), 0, 999, "Skor tim 1")
        .map_err(salah)?;
    let skor2 = crate::utils::validators::int_opt(data.get("skor2"), 0, 999, "Skor tim 2")
        .map_err(salah)?;
    let pemenang = match data.get("pemenang_id").and_then(|v| v.as_i64()) {
        Some(p) => p,
        None => {
            if skor1 > skor2 {
                tim1
            } else if skor2 > skor1 {
                tim2
            } else {
                return Err(salah(
                    "Skor seri. Silakan tentukan tim pemenang secara manual.",
                ));
            }
        }
    };
    if pemenang != tim1 && pemenang != tim2 {
        return Err(salah("Pemenang harus salah satu tim di match ini"));
    }

    repo::update_skor(&st.pool, match_id, skor1, skor2, pemenang)
        .await
        .map_err(galat)?;

    let stage = repo::get_stage(&st.pool, m.tahap_id)
        .await
        .map_err(galat)?
        .ok_or_else(|| salah("Tahap tidak ditemukan"))?;
    m.pemenang_id = Some(pemenang);
    if stage.tipe_format == "single_elimination" {
        advance(&st.pool, &m, pemenang).await.map_err(galat)?;
    }

    let stages = repo::stages(&st.pool, m.turnamen_id).await.map_err(galat)?;
    if let Some(terakhir) = stages.iter().max_by_key(|s| s.urutan) {
        if terakhir.id == m.tahap_id {
            let semua = repo::matches_of_stage(&st.pool, terakhir.id)
                .await
                .map_err(galat)?;
            if semua.iter().all(|x| x.pemenang_id.is_some()) {
                repo::set_stage_status(&st.pool, terakhir.id, "selesai")
                    .await
                    .map_err(galat)?;
                repo::set_status(&st.pool, m.turnamen_id, "selesai")
                    .await
                    .map_err(galat)?;
            }
        }
    }

    let nama = repo::nama_tim(&st.pool, m.turnamen_id)
        .await
        .map_err(galat)?;
    let label = |id: Option<i64>| {
        id.and_then(|v| nama.get(&v).cloned())
            .unwrap_or_else(|| "Bye".into())
    };
    crate::utils::logger::audit_json(
        operator,
        "TOURNAMENT_SCORE_UPDATE",
        &format!(
            "Skor pertandingan match_{match_id} diperbarui: {} ({skor1}) vs {} ({skor2})",
            label(Some(tim1)),
            label(Some(tim2))
        ),
        None,
        "",
        "",
        json!({"match_id": match_id, "tim1": label(Some(tim1)), "tim2": label(Some(tim2)),
               "skor1": skor1, "skor2": skor2, "pemenang": label(Some(pemenang))}),
    );
    Ok(m.to_json(&nama))
}

pub async fn next_swiss(st: &AppState, t_id: i64, operator: &str) -> Hasil<i64> {
    let _guard = st.write().await;
    let t = repo::get_by_id(&st.pool, t_id)
        .await
        .map_err(galat)?
        .ok_or_else(|| salah("Turnamen tidak ditemukan"))?;
    let stages = repo::stages(&st.pool, t.id).await.map_err(galat)?;
    let stage = stages
        .iter()
        .find(|s| s.tipe_format == "swiss" && s.status.as_deref() == Some("aktif"))
        .ok_or_else(|| salah("Tidak ada Swiss Stage yang sedang aktif pada turnamen ini"))?;
    let matches = repo::matches_of_stage(&st.pool, stage.id)
        .await
        .map_err(galat)?;
    if matches.is_empty() {
        return Err(salah("Tidak ada pertandingan terdaftar di stage ini"));
    }
    let ronde = matches.iter().map(|m| m.round_number).max().unwrap_or(1);
    if matches
        .iter()
        .any(|m| m.round_number == ronde && m.pemenang_id.is_none())
    {
        return Err(salah(format!(
            "Ronde {ronde} belum selesai. Mohon lengkapi seluruh skor terlebih dahulu."
        )));
    }
    let bo = matches[0].bo_format.unwrap_or(1);
    pair_swiss(&st.pool, stage.id, ronde + 1, bo)
        .await
        .map_err(galat)?;
    crate::utils::logger::audit_json(
        operator,
        "TOURNAMENT_STAGE_UPDATE",
        &format!("Swiss Stage ronde {} dimulai", ronde + 1),
        None,
        "",
        "",
        json!({"stage": stage.nama, "status": stage.status, "round": ronde + 1}),
    );
    Ok(ronde + 1)
}

pub async fn finish_stage(
    st: &AppState,
    stage_id: i64,
    tim_ids: &[i64],
    operator: &str,
) -> Hasil<String> {
    let _guard = st.write().await;
    let stage = repo::get_stage(&st.pool, stage_id)
        .await
        .map_err(galat)?
        .ok_or_else(|| salah("Tahap tidak ditemukan"))?;
    if stage.status.as_deref() == Some("selesai") {
        return Err(salah("Tahap sudah selesai"));
    }
    if tim_ids.is_empty() {
        return Err(salah(
            "Harap pilih tim yang akan diloloskan ke babak berikutnya",
        ));
    }
    let unik: Vec<i64> = {
        let set: HashSet<i64> = tim_ids.iter().copied().collect();
        set.into_iter().collect()
    };
    let qualified = repo::teams_by_ids(&st.pool, &unik, stage.turnamen_id)
        .await
        .map_err(galat)?;
    if qualified.len() != unik.len() {
        return Err(salah("Tim tidak valid untuk turnamen ini"));
    }

    let stages = repo::stages(&st.pool, stage.turnamen_id)
        .await
        .map_err(galat)?;
    let next = stages
        .iter()
        .find(|s| s.urutan == stage.urutan + 1)
        .cloned();
    if let Some(n) = &next {
        if !repo::matches_of_stage(&st.pool, n.id)
            .await
            .map_err(galat)?
            .is_empty()
        {
            return Err(salah("Bracket babak berikutnya sudah dibuat"));
        }
    }

    repo::set_stage_status(&st.pool, stage.id, "selesai")
        .await
        .map_err(galat)?;
    let pesan = match next {
        Some(n) => {
            repo::set_stage_status(&st.pool, n.id, "aktif")
                .await
                .map_err(galat)?;
            let bo = repo::matches_of_stage(&st.pool, stage_id)
                .await
                .map_err(galat)?
                .first()
                .and_then(|m| m.bo_format)
                .unwrap_or(1);
            let ids: Vec<i64> = qualified.iter().map(|t| t.id).collect();
            generate_bracket(&st.pool, stage.turnamen_id, n.id, &ids, bo)
                .await
                .map_err(galat)?;
            format!(
                "Tahap {} diselesaikan. {} tim diloloskan ke {}.",
                stage.nama,
                qualified.len(),
                n.nama
            )
        }
        None => {
            repo::set_status(&st.pool, stage.turnamen_id, "selesai")
                .await
                .map_err(galat)?;
            let t = repo::get_by_id(&st.pool, stage.turnamen_id)
                .await
                .map_err(galat)?;
            format!(
                "Turnamen {} telah selesai.",
                t.map(|x| x.nama).unwrap_or_default()
            )
        }
    };

    crate::utils::logger::audit_json(
        operator,
        "TOURNAMENT_STAGE_UPDATE",
        &format!("Stage '{}' selesai. Msg: {pesan}", stage.nama),
        None,
        "",
        "",
        json!({"stage": stage.nama, "status": "selesai", "message": pesan}),
    );
    Ok(pesan)
}

pub async fn delete(st: &AppState, t_id: i64, operator: &str) -> Hasil<String> {
    let _guard = st.write().await;
    let t = repo::get_by_id(&st.pool, t_id)
        .await
        .map_err(galat)?
        .ok_or_else(|| (404, "Turnamen tidak ditemukan".to_string()))?;
    repo::delete(&st.pool, t_id).await.map_err(galat)?;
    crate::utils::logger::audit_json(
        operator,
        "TOURNAMENT_DELETE",
        &format!("Turnamen '{}' berhasil dihapus", t.nama),
        None,
        "",
        "",
        json!({"nama_turnamen": t.nama}),
    );
    Ok(t.nama)
}
