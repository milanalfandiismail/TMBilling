//! Riwayat transaksi portal member.

use std::sync::Arc;

use axum::response::Response;
use serde_json::{json, Value};

use crate::state::AppState;
use crate::utils::http;
use crate::utils::time::format_db_str;

use super::filters::member_tx_jenis_display;

pub(super) async fn history_tx(
    st: &Arc<AppState>,
    mid: i64,
    filter_clause: &str,
    search: &str,
    like_pat: &str,
    per_page: i64,
    page_req: i64,
    tz_name: &str,
    tz_lbl: &str,
) -> Response {
    let count_sql = format!(
        "SELECT COUNT(*) FROM transaksi
         WHERE member_id = ?
           AND {filter_clause}
           AND (? = '' OR LOWER(COALESCE(keterangan,'')) LIKE ? OR LOWER(COALESCE(no_nota,'')) LIKE ?)"
    );
    let total: i64 = sqlx::query_scalar(&count_sql)
        .bind(mid)
        .bind(search)
        .bind(like_pat)
        .bind(like_pat)
        .fetch_one(&st.pool)
        .await
        .unwrap_or(0);

    let pages = ((total + per_page - 1) / per_page).max(1);
    let page = page_req.min(pages);
    let rows_sql = format!(
        "SELECT jenis, jumlah, keterangan, COALESCE(dibuat_pada,''), COALESCE(is_refunded,0), COALESCE(menit,0), no_nota
         FROM transaksi
         WHERE member_id = ?
           AND {filter_clause}
           AND (? = '' OR LOWER(COALESCE(keterangan,'')) LIKE ? OR LOWER(COALESCE(no_nota,'')) LIKE ?)
         ORDER BY dibuat_pada DESC, id DESC LIMIT ? OFFSET ?"
    );
    type PortalTxRow = (
        String,
        i64,
        Option<String>,
        String,
        i64,
        i64,
        Option<String>,
    );
    let rows: Vec<PortalTxRow> = sqlx::query_as(&rows_sql)
        .bind(mid)
        .bind(search)
        .bind(like_pat)
        .bind(like_pat)
        .bind(per_page)
        .bind((page - 1) * per_page)
        .fetch_all(&st.pool)
        .await
        .unwrap_or_default();

    let items: Vec<Value> = rows
        .into_iter()
        .map(|(jenis, jumlah, ket, dibuat, refund, menit, no_nota)| {
            json!({
                "jenis": jenis,
                "jenis_display": member_tx_jenis_display(&jenis),
                "jumlah": jumlah,
                "keterangan": ket,
                "dibuat_pada": format_db_str(&dibuat, tz_name, "%d-%m-%Y %H:%M %Z"),
                "is_refunded": refund == 1,
                "menit": menit,
                "no_nota": no_nota
            })
        })
        .collect();

    http::json(
        200,
        json!({
            "success": true,
            "kind": "tx",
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
