use crate::repositories::paket as paket_repo;
use crate::state::AppState;
use crate::utils::logger;
use serde_json::json;

pub async fn archive(st: &AppState, id: i64, operator: &str) -> Result<(), String> {
    let paket = paket_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Paket tidak ditemukan")?;
    let _guard = st.write().await;
    sqlx::query("UPDATE paket SET aktif = 0 WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "ARSIP_PAKET",
        &format!("Paket {} diarsipkan", paket.nama),
        None,
        "",
        "",
        json!({"nama_paket": paket.nama, "paket_id": id}),
    );
    Ok(())
}

pub async fn restore(st: &AppState, id: i64, operator: &str) -> Result<(), String> {
    let paket = paket_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Paket tidak ditemukan")?;
    if paket.active() {
        return Err("Paket tidak dalam arsip".into());
    }
    let _guard = st.write().await;
    sqlx::query("UPDATE paket SET aktif = 1 WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "RESTORE_PAKET",
        &format!("Paket {} dipulihkan dari arsip", paket.nama),
        None,
        "",
        "",
        json!({"nama_paket": paket.nama, "paket_id": id}),
    );
    Ok(())
}

/// Hapus (soft delete): paket dinonaktifkan agar riwayat sesi/transaksi tetap merujuk paket.
pub async fn delete(st: &AppState, id: i64, operator: &str) -> Result<(), String> {
    let paket = paket_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Paket tidak ditemukan")?;
    if paket_repo::count_aktif_sesi(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        > 0
    {
        return Err("Paket ini sedang dipakai member/guest yang sedang main!".into());
    }
    let _guard = st.write().await;
    sqlx::query("UPDATE paket SET aktif = 0 WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "HAPUS_PAKET",
        &format!("Paket {} dinonaktifkan (soft delete)", paket.nama),
        None,
        "",
        "",
        json!({"nama_paket": paket.nama}),
    );
    Ok(())
}
