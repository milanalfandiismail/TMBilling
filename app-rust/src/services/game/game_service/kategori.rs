use crate::repositories::game as game_repo;
use crate::state::AppState;
use crate::utils::validators;
use serde_json::Value;

pub async fn kategori_all(st: &AppState) -> Result<Vec<crate::models::game::GameKategori>, String> {
    game_repo::kategori_all(&st.pool)
        .await
        .map_err(|e| e.to_string())
}

pub async fn kategori_create(
    st: &AppState,
    data: &Value,
) -> Result<crate::models::game::GameKategori, String> {
    let nama = validators::text(
        data.get("nama").and_then(Value::as_str).unwrap_or(""),
        2,
        50,
        "Nama Kategori Game",
        true,
    )?;
    if game_repo::kategori_by_nama(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err(format!("Kategori '{nama}' sudah ada"));
    }
    let _guard = st.write().await;
    let id = game_repo::kategori_insert(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?;
    game_repo::kategori_get(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Kategori tidak ditemukan".into())
}

pub async fn kategori_delete(st: &AppState, id: i64) -> Result<(), String> {
    game_repo::kategori_get(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Kategori tidak ditemukan")?;
    let _guard = st.write().await;
    game_repo::kategori_delete(&st.pool, id)
        .await
        .map_err(|e| e.to_string())
}
