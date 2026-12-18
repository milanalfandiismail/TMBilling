//! Riwayat sesi portal member.

use std::sync::Arc;

use axum::response::Response;
use serde_json::{json, Value};

use crate::state::AppState;
use crate::utils::http;
use crate::utils::time::format_db_str;

pub(super) async fn history_sesi(
    st: &Arc<AppState>,
    mid: i64,
    search: &str,
    like_pat: &str,
    per_page: i64,
    page_req: i64,
    tz_name: &str,
    tz_lbl: &str,
) -> Response {
    let total: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sesi s LEFT JOIN pc p ON p.id = s.pc_id
             WHERE s.member_id = ? AND (? = '' OR LOWER(COALESCE(p.kode,'')) LIKE ?)",
    )
    .bind(mid)
    .bind(search)
    .bind(like_pat)
    .fetch_one(&st.pool)
    .await
    .unwrap_or(0);

    let pages = ((total + per_page - 1) / per_page).max(1);
    let page = page_req.min(pages);
    type PortalSesiRow = (Option<String>, String, Option<String>, String, i64);
    let sql_portal = format!(
        "SELECT p.kode, s.mulai_pada, s.selesai_pada, s.status,
                    CAST({} AS INTEGER)
             FROM sesi s LEFT JOIN pc p ON p.id = s.pc_id
             WHERE s.member_id = ? AND (? = '' OR LOWER(COALESCE(p.kode,'')) LIKE ?)
             ORDER BY s.mulai_pada DESC LIMIT ? OFFSET ?",
        crate::repositories::sql_fragments::MENIT_TERPAKAI_SQL
    );
    let rows: Vec<PortalSesiRow> = sqlx::query_as(&sql_portal)
        .bind(mid)
        .bind(search)
        .bind(like_pat)
        .bind(per_page)
        .bind((page - 1) * per_page)
        .fetch_all(&st.pool)
        .await
        .unwrap_or_default();

    let items: Vec<Value> = rows
        .into_iter()
        .map(|(kode, mulai, selesai, status, menit)| {
            json!({
                "pc_kode": kode.unwrap_or_else(|| "-".into()),
                "mulai_pada": format_db_str(&mulai, tz_name, "%d-%m-%Y %H:%M %Z"),
                "mulai_pada_full": format_db_str(&mulai, tz_name, "%d-%m-%Y %H:%M %Z"),
                "selesai_pada": selesai,
                "status": status,
                "menit_terpakai": menit
            })
        })
        .collect();

    http::json(
        200,
        json!({
            "success": true,
            "kind": "sesi",
            "items": items,
            "timezone_label": tz_lbl,
            "pagination": {
                "page": page, "pages": pages, "total": total,
                "has_prev": page > 1, "prev_num": page - 1,
                "has_next": page < pages, "next_num": page + 1
            }
        }),
    )
}
