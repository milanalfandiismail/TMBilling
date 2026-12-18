use super::helper::{hapus_icon, sekarang};
use crate::repositories::game as game_repo;
use crate::state::AppState;
use crate::utils::logger;
use serde_json::json;

pub async fn archive(st: &AppState, game_id: i64, operator: &str) -> Result<String, String> {
    let game = game_repo::get_by_id(&st.pool, game_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Game tidak ditemukan")?;
    if !game.active() {
        return Ok(format!("Game '{}' sudah diarsipkan", game.nama));
    }
    let _guard = st.write().await;
    sqlx::query("UPDATE game SET aktif = 0, updated_at = ? WHERE id = ?")
        .bind(sekarang())
        .bind(game_id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "GAME_ARCHIVE",
        &format!("Game '{}' diarsipkan", game.nama),
        None,
        "",
        "",
        json!({"nama": game.nama, "kategori": game.kategori}),
    );
    Ok(format!("Game '{}' berhasil diarsipkan", game.nama))
}

pub async fn restore(st: &AppState, game_id: i64, operator: &str) -> Result<String, String> {
    let game = game_repo::get_by_id(&st.pool, game_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Game tidak ditemukan")?;
    if game.active() {
        return Err("Game tidak dalam arsip".into());
    }
    let _guard = st.write().await;
    sqlx::query("UPDATE game SET aktif = 1, updated_at = ? WHERE id = ?")
        .bind(sekarang())
        .bind(game_id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "RESTORE_GAME",
        &format!("Game '{}' dipulihkan dari arsip", game.nama),
        None,
        "",
        "",
        json!({"nama": game.nama}),
    );
    Ok(format!("Game '{}' berhasil dipulihkan", game.nama))
}

pub async fn delete(st: &AppState, game_id: i64, operator: &str) -> Result<String, String> {
    let game = game_repo::get_by_id(&st.pool, game_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Game tidak ditemukan")?;
    if let Some(icon) = game.icon.clone() {
        hapus_icon(st, &icon).await;
    }
    let _guard = st.write().await;
    game_repo::delete(&st.pool, game_id)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "GAME_DELETE",
        &format!("Game '{}' berhasil dihapus dari katalog", game.nama),
        None,
        "",
        "",
        json!({"nama": game.nama, "kategori": game.kategori}),
    );
    Ok(format!("Game '{}' berhasil dihapus", game.nama))
}
