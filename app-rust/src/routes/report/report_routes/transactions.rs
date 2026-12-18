use axum::extract::{Path, State};
use axum::response::Response;
use serde_json::json;
use std::sync::Arc;

use super::helpers::salah;
use crate::middleware::auth::{self, Kasir};
use crate::services::report::report_service as rep;
use crate::state::AppState;
use crate::utils::http;

type St = State<Arc<AppState>>;

pub async fn clear_transactions(State(st): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    match rep::clear_all_transactions(&st, &kasir.user.username).await {
        Ok(()) => http::json(
            200,
            json!({"success": true, "message": "Seluruh riwayat transaksi berhasil dikosongkan"}),
        ),
        Err(e) => salah(e),
    }
}

pub async fn delete_transaction(State(st): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    match rep::delete_transaction(&st, id, &kasir.user.username).await {
        Ok(true) => http::json(
            200,
            json!({"success": true, "message": "Struk berhasil dihapus"}),
        ),
        Ok(false) => http::json(404, json!({"error": "Struk tidak ditemukan"})),
        Err(e) => salah(e),
    }
}

pub async fn clear_date_transactions(
    State(st): St,
    kasir: Kasir,
    Path(tanggal): Path<String>,
) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    match rep::clear_transactions_by_date(&st, &tanggal, &kasir.user.username).await {
        Ok(()) => http::json(
            200,
            json!({"success": true, "message": format!("Transaksi tanggal {tanggal} berhasil dihapus")}),
        ),
        Err(e) => salah(e),
    }
}
