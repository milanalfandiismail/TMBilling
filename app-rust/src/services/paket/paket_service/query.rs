use crate::models::paket::Paket;
use crate::repositories::{grup as grup_repo, paket as paket_repo};
use crate::state::AppState;

pub async fn get_all(
    st: &AppState,
    aktif_only: bool,
    grup: Option<&str>,
    search: Option<&str>,
) -> anyhow::Result<Vec<Paket>> {
    let grup_id = match grup {
        Some(raw) if !raw.is_empty() && raw != "null" && raw != "undefined" => {
            match raw.parse::<i64>() {
                Ok(id) => Some(id),
                Err(_) => grup_repo::find_by_nama(&st.pool, raw).await?.map(|g| g.id),
            }
        }
        _ => None,
    };
    paket_repo::get_all(&st.pool, aktif_only, grup_id, search).await
}
