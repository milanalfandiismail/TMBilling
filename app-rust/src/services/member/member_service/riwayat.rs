use serde_json::{json, Value};

use super::helpers::terapkan_kadaluarsa;
use crate::repositories::{member as repo, transaksi as trx_repo};
use crate::state::AppState;
use crate::utils::time::{now_db, parse_dt};

pub async fn riwayat(st: &AppState, member_id: i64) -> Result<Value, String> {
    let Some(mut member) = repo::get_by_id(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Ok(json!({"paket": []}));
    };
    terapkan_kadaluarsa(&mut member, now_db());
    let rows = trx_repo::riwayat_paket_member(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?;

    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let mut items = Vec::new();
    for row in rows {
        let base = row.paket_durasi_menit.unwrap_or(0).max(1);
        let qty = (row.menit / base).max(1);
        items.push(json!({
            "id": row.id,
            "nama": row.paket_nama.clone().unwrap_or_else(|| "Paket Dihapus".into()),
            "durasi_menit": row.menit,
            "base_durasi_menit": row.paket_durasi_menit.unwrap_or(0),
            "qty": qty,
            "harga": row.jumlah,
            "dibuat_pada": row
                .dibuat_pada
                .as_deref()
                .and_then(parse_dt)
                .map(|d| crate::utils::time::format_display(d, &tz)),
            "jenis": row.jenis,
        }));
    }
    Ok(json!({"paket": items}))
}
