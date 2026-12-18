use serde_json::json;

use crate::repositories::sesi as repo;
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};

use super::super::{insert_transaksi, update_saldo_pemakai};

pub async fn tutup(st: &AppState, sesi_id: i64, operator: &str) -> Result<(), String> {
    let _guard = st.write().await;
    tutup_locked(st, sesi_id, operator).await
}

/// Versi tanpa memegang `WRITE_LOCK` (dipakai cleanup & alur client yang sudah mengunci).
pub async fn tutup_locked(st: &AppState, sesi_id: i64, operator: &str) -> Result<(), String> {
    let sesi = repo::get_aktif_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Sesi tidak ditemukan")?;
    let sisa = sesi.sisa_menit(now_db());
    let now = db_str(now_db());
    let user_id = nota::user_id(&st.pool, operator).await;

    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    update_saldo_pemakai(&mut tx, &sesi, sisa).await?;
    sqlx::query(
        "UPDATE sesi SET status = 'selesai', selesai_pada = ?, is_afk = 0, afk_pin = NULL, \
         afk_sejak = NULL WHERE id = ?",
    )
    .bind(&now)
    .bind(sesi.id)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    if sesi.tipe == "admin" {
        if let Some(pc_id) = sesi.pc_id {
            sqlx::query("UPDATE pc SET is_admin_mode = 0 WHERE id = ?")
                .bind(pc_id)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;
        }
    }
    insert_transaksi(
        &mut tx,
        Some(sesi.id),
        sesi.member_id,
        None,
        "tutup_sesi",
        0,
        0,
        &format!("Sesi {} ditutup oleh {operator}", sesi.tipe),
        None,
        None,
        operator,
        user_id,
    )
    .await?;
    tx.commit().await.map_err(|e| e.to_string())?;

    let terpakai = sesi.menit_terpakai(now_db());
    logger::audit_json(
        operator,
        "TUTUP_SESI",
        &format!(
            "{} | PC:{} | Main:{terpakai}m",
            sesi.tipe.to_uppercase(),
            sesi.pc_kode.clone().unwrap_or_default()
        ),
        None,
        "",
        "",
        json!({
            "tipe": sesi.tipe,
            "menit_terpakai": terpakai,
            "pc_kode": sesi.pc_kode,
        }),
    );
    Ok(())
}
