use serde_json::{json, Value};

use crate::repositories::sesi as repo;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};

use super::common::label;

pub async fn resolve_tutup(st: &AppState, sesi_id: i64, operator: &str) -> Result<Value, String> {
    let _guard = st.write().await;
    let sesi = repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Sesi tidak ditemukan")?;
    if !sesi.is_blackout_suspect || sesi.is_blackout_resolved {
        return Err("Sesi bukan suspect blackout yang valid".into());
    }
    let now = now_db();
    let target = label(&sesi);
    let user_id = crate::services::transaksi::user_id(&st.pool, operator).await;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    sqlx::query("UPDATE sesi SET is_blackout_resolved = 1, waktu_resolved = ? WHERE id = ?")
        .bind(db_str(now))
        .bind(sesi.id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query(
        "INSERT INTO transaksi (sesi_id, member_id, user_id, jenis, jumlah, menit, keterangan, \
         dibuat_pada, is_refunded, operator) VALUES (?, ?, ?, 'tutup_sesi', 0, 0, ?, ?, 0, ?)",
    )
    .bind(sesi.id)
    .bind(sesi.member_id)
    .bind(user_id)
    .bind(format!(
        "Blackout resolved: {target} ditutup tanpa kompensasi"
    ))
    .bind(db_str(now))
    .bind(operator)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "BLACKOUT_RESOLVE_TUTUP",
        &format!("{target} ditutup"),
        None,
        "",
        "",
        json!({"sesi_id": sesi.id}),
    );
    Ok(json!({"target": target}))
}
