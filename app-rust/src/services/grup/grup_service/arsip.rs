use crate::repositories::grup as grup_repo;
use crate::state::AppState;
use crate::utils::logger;
use serde_json::json;

/// Arsip berantai: PC, paket, dan member aktif di grup ikut dinonaktifkan.
pub async fn archive(st: &AppState, id: i64, operator: &str) -> Result<(), String> {
    let grup = grup_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Grup tidak ditemukan")?;
    if !grup.active() {
        return Err("Grup tidak dalam arsip".into());
    }
    let _guard = st.write().await;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let sesi_aktif: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM sesi s JOIN pc p ON p.id = s.pc_id WHERE p.grup_id = ? AND s.status = 'aktif'",
    )
    .bind(id)
    .fetch_one(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    if sesi_aktif.0 > 0 {
        return Err("Masih ada sesi aktif di grup ini".into());
    }
    let mut jumlah = [0u64; 3];
    for (i, sql) in [
        "UPDATE pc SET aktif = 0 WHERE grup_id = ? AND aktif = 1",
        "UPDATE paket SET aktif = 0 WHERE grup_id = ? AND aktif = 1",
        "UPDATE member SET aktif = 0 WHERE grup_id = ? AND aktif = 1",
    ]
    .iter()
    .enumerate()
    {
        jumlah[i] = sqlx::query(sql)
            .bind(id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?
            .rows_affected();
    }
    sqlx::query("UPDATE grup SET aktif = 0 WHERE id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "ARSIP_GRUP",
        &format!("Grup {} diarsipkan", grup.nama),
        None,
        "",
        "",
        json!({"nama_grup": grup.nama, "pc": jumlah[0], "paket": jumlah[1], "member": jumlah[2]}),
    );
    Ok(())
}

pub async fn restore(st: &AppState, id: i64, operator: &str) -> Result<(), String> {
    let grup = grup_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Grup tidak ditemukan")?;
    if grup.active() {
        return Err("Grup tidak dalam arsip".into());
    }
    let _guard = st.write().await;
    sqlx::query("UPDATE grup SET aktif = 1 WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "RESTORE_GRUP",
        &format!("Grup {} dipulihkan dari arsip", grup.nama),
        None,
        "",
        "",
        json!({"nama_grup": grup.nama}),
    );
    Ok(())
}
