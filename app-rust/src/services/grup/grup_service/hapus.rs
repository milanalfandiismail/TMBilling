use crate::repositories::grup as grup_repo;
use crate::state::AppState;
use crate::utils::logger;
use serde_json::json;

async fn hitung(st: &AppState, sql: &str, id: i64) -> Result<i64, String> {
    let row: (i64,) = sqlx::query_as(sql)
        .bind(id)
        .fetch_one(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(row.0)
}

pub async fn delete(st: &AppState, id: i64, operator: &str) -> Result<(), String> {
    let grup = grup_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Grup tidak ditemukan")?;
    let _guard = st.write().await;
    if hitung(st, "SELECT COUNT(*) FROM member WHERE grup_id = ?", id).await? > 0 {
        return Err(format!(
            "Grup {} tidak bisa dihapus karena masih ada Member",
            grup.nama
        ));
    }
    if hitung(st, "SELECT COUNT(*) FROM pc WHERE grup_id = ?", id).await? > 0 {
        return Err(format!(
            "Grup {} masih digunakan oleh beberapa PC",
            grup.nama
        ));
    }
    if hitung(st, "SELECT COUNT(*) FROM paket WHERE grup_id = ?", id).await? > 0 {
        return Err(format!("Grup {} masih memiliki paket", grup.nama));
    }
    sqlx::query("DELETE FROM grup WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "HAPUS_GRUP",
        &format!("Grup {} dihapus", grup.nama),
        None,
        "",
        "",
        json!({"nama_grup": grup.nama}),
    );
    Ok(())
}
