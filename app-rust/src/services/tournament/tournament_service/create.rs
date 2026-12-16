use serde_json::{json, Value};

use crate::repositories::tournament as repo;
use crate::state::AppState;

use super::create_stage::susun_stage;
use super::tournament_bracket::{generate_bracket, now_db, salah};
use super::{galat, Hasil};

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
        return Err(salah(
            "Tipe Format Turnamen tidak valid. Pilihan yang tersedia: playoff, swiss, multi"
                .to_string(),
        ));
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
            susun_stage(&st.pool, t_id, &jalur, bo, &ids, &now).await?;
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
