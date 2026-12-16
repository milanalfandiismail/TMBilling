//! Statistik database dan helper ukuran.

use crate::middleware::auth::{admin_only, Kasir};
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::{json, Value};
use std::sync::Arc;

pub async fn database_stats(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let ukuran = std::fs::metadata(&st.cfg.db_path)
        .map(|m| m.len())
        .unwrap_or(0);
    let mut hitung = serde_json::Map::new();
    for t in [
        "transaksi",
        "transaksi_menu",
        "sesi",
        "member",
        "pc",
        "menu_item",
    ] {
        let n: Option<(i64,)> = sqlx::query_as(&format!("SELECT COUNT(*) FROM \"{t}\""))
            .fetch_optional(&st.pool)
            .await
            .ok()
            .flatten();
        hitung.insert(t.to_string(), json!(n.map(|v| v.0).unwrap_or(0)));
    }
    http::json(
        200,
        json!({"success": true, "stats": {"db_size_bytes": ukuran, "db_size_human": format!("{:.2} MB", ukuran as f64 / 1_048_576.0), "rows": hitung}}),
    )
}

pub(super) fn ukuran_manusia(b: u64) -> String {
    let mut v = b as f64;
    for u in ["B", "KB", "MB", "GB"] {
        if v < 1024.0 {
            return format!("{v:.2} {u}");
        }
        v /= 1024.0;
    }
    format!("{v:.2} TB")
}

pub fn _unused(_: Value) {}
