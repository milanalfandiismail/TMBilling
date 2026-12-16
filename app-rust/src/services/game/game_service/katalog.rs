use crate::models::game::Game;
use crate::repositories::game as game_repo;
use crate::state::AppState;

pub async fn get_all(
    st: &AppState,
    aktif_only: bool,
    kategori: Option<&str>,
    tipe: Option<&str>,
    search: Option<&str>,
    limit: Option<i64>,
    offset: i64,
) -> Result<Vec<Game>, String> {
    game_repo::get_all(&st.pool, aktif_only, kategori, tipe, search, limit, offset)
        .await
        .map_err(|e| e.to_string())
}
