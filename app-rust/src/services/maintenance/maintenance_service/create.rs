use serde_json::{json, Value};

use super::common::{galat, pilihan, salah, Hasil};
use crate::repositories::maintenance as repo;
use crate::state::AppState;
use crate::utils::{time, validators};

pub async fn create(st: &AppState, data: &Value, reporter: &str) -> Hasil<Value> {
    let pc_id = data
        .get("pc_id")
        .and_then(|v| {
            v.as_i64()
                .or_else(|| v.as_str().and_then(|s| s.trim().parse().ok()))
        })
        .ok_or_else(|| salah("PC tidak ditemukan"))?;
    let kategori = data.get("kategori").and_then(|v| v.as_str()).unwrap_or("");
    let prioritas = data.get("prioritas").and_then(|v| v.as_str()).unwrap_or("");
    let judul = data.get("judul").and_then(|v| v.as_str()).unwrap_or("");
    let deskripsi = data.get("deskripsi").and_then(|v| v.as_str());

    let _ = crate::repositories::pc::get_by_id(&st.pool, pc_id)
        .await
        .map_err(|e| (500, e.to_string()))?
        .ok_or_else(|| salah(format!("PC dengan ID {pc_id} tidak ditemukan.")))?;

    let kategori = pilihan(
        kategori,
        &["HARDWARE", "SOFTWARE", "JARINGAN", "LAINNYA"],
        "Kategori Tiket",
    )?;
    let prioritas = pilihan(
        prioritas,
        &["RENDAH", "SEDANG", "TINGGI", "KRITIS"],
        "Prioritas Tiket",
    )?;
    let judul = validators::text_opt(
        Some(&Value::String(judul.to_string())),
        3,
        150,
        "Judul Tiket",
        true,
    )
    .map_err(salah)?;
    let deskripsi = match deskripsi {
        Some(v) if !v.is_empty() => Some(
            validators::text_opt(
                Some(&Value::String(v.to_string())),
                0,
                1000,
                "Deskripsi Tiket",
                false,
            )
            .map_err(salah)?,
        ),
        _ => None,
    };

    let now = time::db_str(time::now_db());
    let id = {
        let _guard = st.write().await;
        let id = repo::insert(
            &st.pool,
            repo::InsertTiket {
                pc_id,
                reporter,
                kategori: &kategori,
                prioritas: &prioritas,
                judul: &judul,
                deskripsi: deskripsi.as_deref(),
                now: &now,
            },
        )
        .await
        .map_err(galat)?;
        if prioritas == "KRITIS" {
            repo::set_pc_aktif(&st.pool, pc_id, false)
                .await
                .map_err(galat)?;
        }
        id
    };

    let tiket = repo::get(&st.pool, id)
        .await
        .map_err(galat)?
        .ok_or_else(|| salah("Tiket tidak ditemukan"))?;
    crate::utils::logger::audit_json(
        reporter,
        "BUAT_TIKET",
        &format!(
            "Tiket {kategori} PC {} dibuat (Prioritas {prioritas})",
            tiket.pc_kode.clone().unwrap_or_default()
        ),
        None,
        "",
        "",
        json!({"pc_kode": tiket.pc_kode, "reporter": reporter, "kategori": kategori,
               "prioritas": prioritas, "judul": judul}),
    );
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    Ok(tiket.to_json(&tz))
}
