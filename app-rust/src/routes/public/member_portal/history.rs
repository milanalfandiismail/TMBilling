//! Handler riwayat sesi dan transaksi portal member.

use std::sync::Arc;

use axum::extract::{Query, State};
use axum::http::HeaderMap;
use axum::response::Response;

use crate::state::AppState;
use crate::utils::http;

use super::filters::member_tx_filter_clause;
use super::history_sesi::history_sesi;
use super::history_tx::history_tx;
use super::token::sesi;

pub(super) struct HistoryCtx<'a> {
    pub(super) mid: i64,
    pub(super) search: &'a str,
    pub(super) like_pat: &'a str,
    pub(super) per_page: i64,
    pub(super) page_req: i64,
    pub(super) tz_name: &'a str,
    pub(super) tz_lbl: &'a str,
}

#[derive(serde::Deserialize)]
pub struct HistoryQuery {
    pub kind: Option<String>,
    pub page: Option<i64>,
    pub per_page: Option<i64>,
    pub jenis: Option<String>,
    pub q: Option<String>,
}

pub async fn history(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<HistoryQuery>,
) -> Response {
    let Some(mid) = sesi(&st, &headers) else {
        return http::err(401, "Sesi member berakhir, silakan login ulang");
    };
    let kind = q.kind.as_deref().unwrap_or("tx");
    let per_page = q.per_page.unwrap_or(10).clamp(5, 25);
    let page_req = q.page.unwrap_or(1).max(1);
    let search = q.q.unwrap_or_default().trim().to_lowercase();
    let like_pat = format!("%{search}%");

    let tz_name = crate::services::settings::settings_service::active_timezone(&st).await;
    let tz_lbl = crate::utils::time::tz_label(&tz_name);

    let ctx = HistoryCtx {
        mid,
        search: &search,
        like_pat: &like_pat,
        per_page,
        page_req,
        tz_name: &tz_name,
        tz_lbl: &tz_lbl,
    };
    if kind == "sesi" {
        return history_sesi(&st, &ctx).await;
    }

    let jenis_filter = q.jenis.unwrap_or_else(|| "all".into());
    let filter_clause = member_tx_filter_clause(&jenis_filter);
    history_tx(&st, filter_clause, &ctx).await
}
