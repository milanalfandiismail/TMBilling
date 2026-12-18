use serde_json::json;

use super::common::{galat, salah, Hasil};
use crate::repositories::maintenance as repo;
use crate::state::AppState;

pub async fn delete(st: &AppState, id: i64, operator: &str) -> Hasil<String> {
    let _guard = st.write().await;
    let tiket = repo::get(&st.pool, id)
        .await
        .map_err(galat)?
        .ok_or_else(|| salah(format!("Tiket dengan ID {id} tidak ditemukan.")))?;
    let kritis_terbuka = tiket.prioritas == "KRITIS"
        && matches!(tiket.status.as_deref(), Some("BARU") | Some("DIPROSES"));
    repo::delete(&st.pool, id).await.map_err(galat)?;
    if kritis_terbuka {
        if let Some(pc_id) = tiket.pc_id {
            if !repo::ada_kritis_terbuka(&st.pool, pc_id, -1)
                .await
                .map_err(galat)?
            {
                repo::set_pc_aktif(&st.pool, pc_id, true)
                    .await
                    .map_err(galat)?;
            }
        }
    }
    crate::utils::logger::audit_json(
        operator,
        "HAPUS_TIKET",
        "Tiket dihapus",
        None,
        "",
        "",
        json!({"ticket_id": id}),
    );
    Ok(format!("Tiket #{id} berhasil dihapus."))
}
