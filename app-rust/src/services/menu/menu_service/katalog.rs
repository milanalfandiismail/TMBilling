//! Pembacaan katalog dan arsip menu.

use crate::models::menu::MenuItem;
use crate::repositories::menu as repo;
use crate::state::AppState;
use serde_json::{json, Value};

pub async fn get_all(st: &AppState) -> Result<Vec<MenuItem>, String> {
    repo::get_all(&st.pool).await.map_err(|e| e.to_string())
}

pub async fn get_archived(st: &AppState) -> Result<Vec<Value>, String> {
    let rows = repo::get_archived(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    let counts = repo::count_transaksi_grouped(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(rows
        .into_iter()
        .map(|m| {
            let mut v = m.to_json();
            v["transaksi_count"] = json!(counts.get(&m.id).copied().unwrap_or(0));
            v
        })
        .collect())
}
