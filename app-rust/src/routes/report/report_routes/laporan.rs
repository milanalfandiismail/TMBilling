use axum::extract::{Path, Query, State};
use axum::response::Response;
use serde_json::json;
use std::sync::Arc;

use super::helpers::{alias_data, kasir_filter, salah};
use super::params::LaporanQuery;
use crate::middleware::auth::Kasir;
use crate::services::report::report_service as rep;
use crate::state::AppState;
use crate::utils::http;

type St = State<Arc<AppState>>;

pub async fn laporan(State(st): St, kasir: Kasir, Query(q): Query<LaporanQuery>) -> Response {
    match rep::billing(
        &st,
        q.tanggal.as_deref(),
        kasir_filter(&st, &kasir, q.kasir_id).await,
        q.page,
        q.per_page,
        q.metode_pembayaran.as_deref().filter(|m| !m.is_empty()),
        q.q.as_deref().filter(|s| !s.is_empty()),
    )
    .await
    {
        // Nama kunci mengikuti ReportService Python (history_struk) agar UI struk terisi.
        Ok(mut v) => {
            alias_data(&mut v, "history_struk");
            http::json(200, v)
        }
        Err(e) => salah(e),
    }
}

pub async fn laporan_kantin(
    State(st): St,
    kasir: Kasir,
    Query(q): Query<LaporanQuery>,
) -> Response {
    match rep::kantin(
        &st,
        q.tanggal.as_deref(),
        kasir_filter(&st, &kasir, q.kasir_id).await,
        q.page,
        q.per_page,
        q.metode_pembayaran.as_deref().filter(|m| !m.is_empty()),
        q.q.as_deref().filter(|s| !s.is_empty()),
    )
    .await
    {
        Ok(mut v) => {
            alias_data(&mut v, "history_menu");
            http::json(200, v)
        }
        Err(e) => salah(e),
    }
}

pub async fn laporan_harian(State(st): St, kasir: Kasir) -> Response {
    let kasir_id = if kasir.user.role.as_deref() == Some("kasir") {
        Some(kasir.user.id)
    } else {
        None
    };
    match rep::harian(&st, kasir_id).await {
        Ok(v) => http::json(200, v),
        Err(e) => salah(e),
    }
}

pub async fn tanggal_list(State(st): St, _kasir: Kasir) -> Response {
    match rep::tanggal_list(&st).await {
        Ok(v) => http::json(200, v),
        Err(e) => salah(e),
    }
}

pub async fn kasir_list(State(st): St, kasir: Kasir) -> Response {
    match rep::kasir_list(
        &st,
        kasir.user.id,
        kasir.user.role.as_deref().unwrap_or("kasir"),
    )
    .await
    {
        Ok(v) => http::json(200, v),
        Err(e) => salah(e),
    }
}

pub async fn struk(State(st): St, kasir: Kasir, Path(identifier): Path<String>) -> Response {
    match rep::struk(&st, &identifier).await {
        Ok(v) => {
            let milik = v.get("kasir_id").and_then(|x| x.as_i64());
            if kasir.user.role.as_deref() != Some("admin") && milik != Some(kasir.user.id) {
                return http::json(403, json!({"error": "Struk ini milik kasir lain"}));
            }
            http::json(200, v)
        }
        Err(e) => salah(e),
    }
}

pub async fn struk_menu(State(st): St, kasir: Kasir, Path(id): Path<i64>) -> Response {
    match rep::struk_menu(&st, id).await {
        Ok(v) => {
            let milik = v.get("kasir_id").and_then(|x| x.as_i64());
            if kasir.user.role.as_deref() != Some("admin") && milik != Some(kasir.user.id) {
                return http::json(403, json!({"error": "Struk ini milik kasir lain"}));
            }
            http::json(200, v)
        }
        Err(e) => salah(e),
    }
}
