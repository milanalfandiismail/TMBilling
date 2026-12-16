use axum::http::{header, StatusCode};
use axum::response::{IntoResponse, Response};
use serde_json::json;

use crate::middleware::auth::Kasir;
use crate::services::report::report_service as rep;
use crate::state::AppState;
use crate::utils::{http, time};

pub(super) fn salah(e: rep::Salah) -> Response {
    http::json(e.status, json!({"error": e.pesan}))
}

/// Salin `data` ke nama kunci yang dibaca frontend (padanan respons Python).
pub(super) fn alias_data(v: &mut serde_json::Value, key: &str) {
    if let Some(d) = v.get("data").cloned() {
        v[key] = d;
    }
}

pub(super) async fn kasir_filter(
    st: &AppState,
    kasir: &Kasir,
    diminta: Option<String>,
) -> Option<i64> {
    if kasir.user.role.as_deref() == Some("kasir") {
        return Some(kasir.user.id);
    }
    let raw = diminta.unwrap_or_default();
    let s = raw.trim();
    if s.is_empty() || s.eq_ignore_ascii_case("semua") || s.eq_ignore_ascii_case("none") {
        return None;
    }
    if let Ok(id) = s.parse::<i64>() {
        return Some(id);
    }
    let nama = s.strip_prefix("operator:").unwrap_or(s);
    sqlx::query_scalar::<_, i64>("SELECT id FROM user WHERE username = ? COLLATE NOCASE LIMIT 1")
        .bind(nama)
        .fetch_optional(&st.pool)
        .await
        .ok()
        .flatten()
}

pub(super) fn pdf_response(bytes: Vec<u8>, filename: &str) -> Response {
    if bytes.is_empty() {
        return http::json(500, json!({"error": "Gagal membuat PDF"}));
    }
    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "application/pdf".to_string()),
            (
                header::CONTENT_DISPOSITION,
                format!("attachment;filename={filename}"),
            ),
        ],
        bytes,
    )
        .into_response()
}

pub(super) fn rapi(n: i64) -> String {
    let neg = n < 0;
    let s = n.abs().to_string();
    let mut out = String::new();
    for (i, c) in s.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 {
            out.push('.');
        }
        out.push(c);
    }
    let hasil: String = out.chars().rev().collect();
    if neg {
        format!("-{hasil}")
    } else {
        hasil
    }
}

pub(super) fn baris_billing(v: &serde_json::Value, tz: &str) -> Vec<String> {
    let mut out = vec![
        format!(
            "Total Pendapatan : Rp {}",
            rapi(
                v.get("total_pendapatan")
                    .and_then(|x| x.as_i64())
                    .unwrap_or(0)
            )
        ),
        format!(
            "Billing          : Rp {}",
            rapi(v.get("total_billing").and_then(|x| x.as_i64()).unwrap_or(0))
        ),
        format!(
            "Kantin           : Rp {}",
            rapi(v.get("total_kantin").and_then(|x| x.as_i64()).unwrap_or(0))
        ),
        format!(
            "Refund           : Rp {}",
            rapi(v.get("total_refund").and_then(|x| x.as_i64()).unwrap_or(0))
        ),
        String::new(),
        "Rincian Transaksi".into(),
        "No Nota | Tanggal | Keterangan | Jumlah | Metode".into(),
    ];
    if let Some(rows) = v.get("data").and_then(|d| d.as_array()) {
        for r in rows {
            out.push(format!(
                "{} | {} | {} | Rp {} | {}",
                r.get("no_nota").and_then(|x| x.as_str()).unwrap_or("-"),
                time::format_db_str(
                    r.get("tanggal").and_then(|x| x.as_str()).unwrap_or("-"),
                    tz,
                    "%d/%m/%Y %H:%M %Z"
                ),
                r.get("keterangan").and_then(|x| x.as_str()).unwrap_or("-"),
                rapi(r.get("jumlah").and_then(|x| x.as_i64()).unwrap_or(0)),
                r.get("metode_pembayaran")
                    .and_then(|x| x.as_str())
                    .unwrap_or("Tunai"),
            ));
        }
    }
    out
}

pub(super) fn csv_escape(s: &str) -> String {
    let safe = if s.starts_with(['=', '+', '-', '@']) {
        format!("'{s}")
    } else {
        s.to_string()
    };
    if safe.contains([',', '"', '\n', '\r']) {
        format!("\"{}\"", safe.replace('"', "\"\""))
    } else {
        safe
    }
}

pub(super) fn csv_response(body: String, filename: &str) -> Response {
    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "text/csv; charset=utf-8".to_string()),
            (
                header::CONTENT_DISPOSITION,
                format!("attachment;filename={filename}"),
            ),
        ],
        format!("\u{FEFF}{body}"),
    )
        .into_response()
}
