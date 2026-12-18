use std::collections::HashSet;

use serde_json::json;

use crate::repositories::tournament as repo;
use crate::state::AppState;

use super::tournament_bracket::{generate_bracket, salah};
use super::{galat, Hasil};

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
