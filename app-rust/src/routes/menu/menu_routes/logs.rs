use crate::middleware::auth::Kasir;
use crate::services::menu::menu_service;
use crate::utils::http;
use axum::extract::{Query, State};
use axum::response::Response;
use serde_json::json;
use std::collections::HashMap;

use super::common::{alasan, St};

pub async fn stock_logs(
    State(state): St,
    _kasir: Kasir,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    let hasil = menu_service::stock_logs(
        &state,
        q.get("tanggal").map(String::as_str),
        q.get("menu_id").map(String::as_str),
        q.get("operator").map(String::as_str),
        q.get("search").map(String::as_str),
        q.get("page").map(String::as_str),
        q.get("per_page").map(String::as_str),
    )
    .await;
    match hasil {
        Ok(h) => http::json(
            200,
            json!({
                "success": true,
                "data": h.items,
                "pagination": {
                    "total": h.total,
                    "page": h.page,
                    "pages": h.pages,
                    "has_prev": h.has_prev,
                    "has_next": h.has_next,
                },
                "operators": h.operators,
                "dates": h.dates,
            }),
        ),
        Err(e) => alasan(e),
    }
}

pub async fn stock_log_dates(State(state): St, _kasir: Kasir) -> Response {
    match menu_service::log_dates(&state).await {
        Ok(dates) => http::json(200, json!({"success": true, "dates": dates})),
        Err(e) => alasan(e),
    }
}
