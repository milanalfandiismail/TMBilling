use std::collections::HashMap;
use std::sync::Arc;

use axum::extract::{Query, State};
use axum::http::HeaderMap;
use axum::response::{IntoResponse, Redirect, Response};
use serde_json::json;

use super::shared::{dasar, gabung, halaman_csrf};
use crate::state::AppState;

pub async fn member_login(
    State(st): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
) -> Response {
    let ctx = dasar(&st).await;
    halaman_csrf("public/member/login.html", ctx, &headers)
}

pub async fn member_dashboard(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    let Some(mid) = crate::routes::public::member_portal::sesi(&st, &headers) else {
        return Redirect::to("/member/login").into_response();
    };
    type MemberPageRow = (
        String,
        String,
        Option<String>,
        Option<String>,
        i64,
        Option<String>,
        String,
        Option<String>,
        bool,
    );
    let member: Option<MemberPageRow> =
        sqlx::query_as(
            "SELECT m.username, m.nama_lengkap, m.email, m.no_hp, COALESCE(m.waktu_tersimpan,0),
                    m.kadaluarsa_pada, COALESCE(g.nama,'reguler'), m.dibuat_pada, COALESCE(m.aktif, 1)
             FROM member m LEFT JOIN grup g ON g.id = m.grup_id WHERE m.id = ?",
        )
        .bind(mid)
        .fetch_optional(&st.pool)
        .await
        .unwrap_or(None);
    let Some((username, nama, email, no_hp, menit, kadaluarsa, grup, dibuat_pada, aktif)) = member
    else {
        return Redirect::to("/member/login").into_response();
    };
    let halaman_ini = q
        .get("tx_page")
        .and_then(|v| v.parse::<i64>().ok())
        .unwrap_or(1)
        .max(1);
    let sesi_page_req = q
        .get("sesi_page")
        .and_then(|v| v.parse::<i64>().ok())
        .unwrap_or(1)
        .max(1);
    let sql_total_menit = format!(
        "SELECT COALESCE(SUM({}),0) FROM sesi s WHERE s.member_id = ?",
        crate::repositories::sql_fragments::MENIT_TERPAKAI_SQL
    );
    let total_menit: i64 = sqlx::query_scalar(&sql_total_menit)
        .bind(mid)
        .fetch_one(&st.pool)
        .await
        .unwrap_or(0);
    let total_spent: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(jumlah),0) FROM transaksi WHERE member_id = ? AND jumlah > 0 AND COALESCE(is_refunded,0) = 0",
    )
    .bind(mid)
    .fetch_one(&st.pool)
    .await
    .unwrap_or(0);
    let total_sesi: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM sesi WHERE member_id = ?")
        .bind(mid)
        .fetch_one(&st.pool)
        .await
        .unwrap_or(0);
    let sesi_pages = ((total_sesi + 9) / 10).max(1);
    let sesi_page = sesi_page_req.min(sesi_pages);
    type MemberSesiRow = (Option<String>, String, Option<String>, String, i64);
    let sql_sesi_member = format!(
        "SELECT p.kode, s.mulai_pada, s.selesai_pada, s.status,
                CAST({} AS INTEGER)
         FROM sesi s LEFT JOIN pc p ON p.id = s.pc_id
         WHERE s.member_id = ? ORDER BY s.mulai_pada DESC LIMIT 10 OFFSET ?",
        crate::repositories::sql_fragments::MENIT_TERPAKAI_SQL
    );
    let sesi: Vec<MemberSesiRow> = sqlx::query_as(&sql_sesi_member)
        .bind(mid)
        .bind((sesi_page - 1) * 10)
        .fetch_all(&st.pool)
        .await
        .unwrap_or_default();
    let tx_filter = crate::routes::public::member_portal::member_tx_filter_clause("all");
    let count_tx_sql =
        format!("SELECT COUNT(*) FROM transaksi WHERE member_id = ? AND {tx_filter}");
    let total_tx: i64 = sqlx::query_scalar(&count_tx_sql)
        .bind(mid)
        .fetch_one(&st.pool)
        .await
        .unwrap_or(0);
    let pages = ((total_tx + 9) / 10).max(1);
    let page = halaman_ini.min(pages);
    let txs_sql = format!(
        "SELECT jenis, jumlah, keterangan, COALESCE(dibuat_pada,''), COALESCE(is_refunded,0), COALESCE(menit,0), no_nota
         FROM transaksi WHERE member_id = ? AND {tx_filter} ORDER BY dibuat_pada DESC, id DESC LIMIT 10 OFFSET ?"
    );
    type MemberTxRow = (
        String,
        i64,
        Option<String>,
        String,
        i64,
        i64,
        Option<String>,
    );
    let txs: Vec<MemberTxRow> = sqlx::query_as(&txs_sql)
        .bind(mid)
        .bind((page - 1) * 10)
        .fetch_all(&st.pool)
        .await
        .unwrap_or_default();
    let mut ctx = dasar(&st).await;
    gabung(
        &mut ctx,
        json!({
            "member": {
                "username": username, "nama_lengkap": nama, "email": email, "no_hp": no_hp,
                "waktu_tersimpan": menit, "kadaluarsa_pada": kadaluarsa, "dibuat_pada": dibuat_pada,
                "aktif": aktif, "grup": {"nama": grup}
            },
            "total_play_hours": (total_menit as f64 / 60.0 * 10.0).round() / 10.0,
            "total_spent": total_spent,
            "sesi_history": sesi.into_iter().map(|(kode, mulai, selesai, status, m)| json!({
                "menit_terpakai": m, "pc": {"kode": kode.unwrap_or_else(|| "-".into())},
                "mulai_pada": mulai, "selesai_pada": selesai, "status": status
            })).collect::<Vec<_>>(),
            "sesi_pagination": {
                "page": sesi_page, "pages": sesi_pages, "total": total_sesi,
                "has_prev": sesi_page > 1, "prev_num": sesi_page - 1,
                "has_next": sesi_page < sesi_pages, "next_num": sesi_page + 1
            },
            "transaksi_history": txs.into_iter().map(|(jenis, jumlah, ket, dibuat, refund, m, no_nota)| json!({
                "jenis": jenis, "jumlah": jumlah, "keterangan": ket, "dibuat_pada": dibuat,
                "is_refunded": refund == 1, "menit": m, "no_nota": no_nota,
                "jenis_display": crate::routes::public::member_portal::member_tx_jenis_display(&jenis)
            })).collect::<Vec<_>>(),
            "tx_pagination": {
                "page": page, "pages": pages, "total": total_tx,
                "has_prev": page > 1, "prev_num": page - 1,
                "has_next": page < pages, "next_num": page + 1
            }
        }),
    );
    halaman_csrf("public/member/dashboard.html", ctx, &headers)
}
