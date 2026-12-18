use serde_json::{json, Value};

use super::common::{galat, pilihan, salah, Hasil};
use crate::repositories::maintenance as repo;
use crate::state::AppState;
use crate::utils::{time, validators};

pub async fn update_status(st: &AppState, id: i64, data: &Value, operator: &str) -> Hasil<Value> {
    let status_mentah = data.get("status").and_then(|v| v.as_str()).unwrap_or("");
    if status_mentah.is_empty() {
        return Err(salah("Status harus diisi"));
    }
    let status = pilihan(
        status_mentah,
        &["BARU", "DIPROSES", "SELESAI", "DITOLAK"],
        "Status Tiket",
    )?;
    let biaya = match data.get("biaya") {
        Some(v) if !v.is_null() => {
            validators::int_opt(Some(v), 0, 100_000_000, "Biaya Perbaikan").map_err(salah)?
        }
        _ => 0,
    };
    let resolusi = data
        .get("resolusi")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty())
        .map(|s| {
            validators::text_opt(
                Some(&Value::String(s.to_string())),
                0,
                1000,
                "Resolusi Tiket",
                false,
            )
        })
        .transpose()
        .map_err(salah)?;

    let now = time::db_str(time::now_db());
    let tiket = {
        let _guard = st.write().await;
        let tiket = repo::get(&st.pool, id)
            .await
            .map_err(galat)?
            .ok_or_else(|| salah(format!("Tiket dengan ID {id} tidak ditemukan.")))?;
        let resolved_at = if status == "SELESAI" {
            Some(now.as_str())
        } else {
            None
        };
        let resolved_by = if status == "SELESAI" {
            Some(operator)
        } else {
            None
        };
        repo::set_status(
            &st.pool,
            repo::UpdateStatus {
                id,
                status: &status,
                resolusi: resolusi.as_deref(),
                biaya,
                resolved_by,
                resolved_at,
                now: &now,
            },
        )
        .await
        .map_err(galat)?;
        if status == "SELESAI" {
            if let Some(pc_id) = tiket.pc_id {
                if !repo::ada_kritis_terbuka(&st.pool, pc_id, id)
                    .await
                    .map_err(galat)?
                {
                    repo::set_pc_aktif(&st.pool, pc_id, true)
                        .await
                        .map_err(galat)?;
                }
            }
        }
        repo::get(&st.pool, id).await.map_err(galat)?
    };
    let tiket = tiket.ok_or_else(|| salah("Tiket tidak ditemukan"))?;

    crate::utils::logger::audit_json(
        operator,
        "UPDATE_TIKET",
        &format!(
            "Tiket PC {} diupdate ke {status}",
            tiket.pc_kode.clone().unwrap_or_default()
        ),
        None,
        "",
        "",
        json!({"pc_kode": tiket.pc_kode, "status": status, "resolved_by": operator, "biaya": biaya}),
    );
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    Ok(tiket.to_json(&tz))
}
