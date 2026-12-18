use serde_json::json;

use crate::repositories::tournament as repo;
use crate::state::AppState;

use super::tournament_bracket::{pair_swiss, salah};
use super::{galat, Hasil};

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
