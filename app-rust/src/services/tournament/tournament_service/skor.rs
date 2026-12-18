use serde_json::{json, Value};

use crate::repositories::tournament as repo;
use crate::state::AppState;

use super::tournament_bracket::{advance, salah};
use super::{galat, Hasil};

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
