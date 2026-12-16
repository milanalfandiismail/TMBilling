use axum::extract::{Query, State};
use axum::response::Response;
use serde_json::json;
use std::sync::Arc;

use super::helpers::{baris_billing, kasir_filter, pdf_response, rapi, salah};
use super::params::{LaporanQuery, LogQuery};
use crate::middleware::auth::{self, Kasir};
use crate::services::report::{log_audit, pdf, report_service as rep};
use crate::state::AppState;
use crate::utils::{http, time};

type St = State<Arc<AppState>>;

pub async fn export_billing(
    State(st): St,
    kasir: Kasir,
    Query(q): Query<LaporanQuery>,
) -> Response {
    let data = match rep::billing(
        &st,
        q.tanggal.as_deref(),
        kasir_filter(&st, &kasir, q.kasir_id).await,
        Some(1),
        Some(1_000),
        q.metode_pembayaran.as_deref().filter(|m| !m.is_empty()),
        None,
    )
    .await
    {
        Ok(v) => v,
        Err(e) => return salah(e),
    };
    let tz = crate::services::settings::settings_service::active_timezone(&st).await;
    let nama =
        crate::services::settings::settings_service::get_or(&st, "warnet_title", "TMBilling").await;
    let judul = format!(
        "Laporan Billing {}",
        data.get("tanggal").and_then(|x| x.as_str()).unwrap_or("-")
    );
    let bytes = match pdf::render(&judul, &nama, &baris_billing(&data, &tz)) {
        Ok(b) => b,
        Err(e) => return http::json(500, json!({"error": e})),
    };
    let cap = time::now_local(&tz).format("%Y%m%d_%H%M%S").to_string();
    pdf_response(bytes, &format!("laporan_billing_{cap}.pdf"))
}

pub async fn export_kantin(State(st): St, kasir: Kasir, Query(q): Query<LaporanQuery>) -> Response {
    let data = match rep::kantin(
        &st,
        q.tanggal.as_deref(),
        kasir_filter(&st, &kasir, q.kasir_id).await,
        Some(1),
        Some(1_000),
        q.metode_pembayaran.as_deref().filter(|m| !m.is_empty()),
        None,
    )
    .await
    {
        Ok(v) => v,
        Err(e) => return salah(e),
    };
    let tz = crate::services::settings::settings_service::active_timezone(&st).await;
    let nama =
        crate::services::settings::settings_service::get_or(&st, "warnet_title", "TMBilling").await;
    let mut baris = vec![
        format!(
            "Total Pemasukan Kantin : Rp {}",
            rapi(
                data.get("total_pendapatan")
                    .and_then(|x| x.as_i64())
                    .unwrap_or(0)
            )
        ),
        String::new(),
        "Rincian Pesanan".into(),
        "No Nota | Tanggal | PC | Total".into(),
    ];
    if let Some(rows) = data.get("data").and_then(|d| d.as_array()) {
        for r in rows {
            baris.push(format!(
                "{} | {} | PC {} | Rp {}",
                r.get("no_nota").and_then(|x| x.as_str()).unwrap_or("-"),
                time::format_db_str(
                    r.get("tanggal").and_then(|x| x.as_str()).unwrap_or("-"),
                    &tz,
                    "%d/%m/%Y %H:%M %Z"
                ),
                r.get("pc_kode").and_then(|x| x.as_str()).unwrap_or("-"),
                rapi(r.get("total").and_then(|x| x.as_i64()).unwrap_or(0)),
            ));
        }
    }
    let judul = format!(
        "Laporan Kantin {}",
        data.get("tanggal").and_then(|x| x.as_str()).unwrap_or("-")
    );
    let bytes = match pdf::render(&judul, &nama, &baris) {
        Ok(b) => b,
        Err(e) => return http::json(500, json!({"error": e})),
    };
    let cap = time::now_local(&tz).format("%Y%m%d_%H%M%S").to_string();
    pdf_response(bytes, &format!("laporan_kantin_{cap}.pdf"))
}

pub async fn export_pnl(State(st): St, kasir: Kasir, Query(q): Query<LaporanQuery>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let data = match rep::billing(
        &st,
        q.tanggal.as_deref(),
        None,
        Some(1),
        Some(1_000),
        None,
        None,
    )
    .await
    {
        Ok(v) => v,
        Err(e) => return salah(e),
    };
    let bill = data
        .get("total_billing")
        .and_then(|x| x.as_i64())
        .unwrap_or(0);
    let kantin = data
        .get("total_kantin")
        .and_then(|x| x.as_i64())
        .unwrap_or(0);
    let baris = vec![
        format!("Pendapatan Billing : Rp {}", rapi(bill)),
        format!("Pendapatan Kantin  : Rp {}", rapi(kantin)),
        format!("Total Pendapatan   : Rp {}", rapi(bill + kantin)),
        format!(
            "Refund             : Rp {}",
            rapi(
                data.get("total_refund")
                    .and_then(|x| x.as_i64())
                    .unwrap_or(0)
            )
        ),
    ];
    let tz = crate::services::settings::settings_service::active_timezone(&st).await;
    let nama =
        crate::services::settings::settings_service::get_or(&st, "warnet_title", "TMBilling").await;
    let judul = format!(
        "Laporan Laba Rugi {}",
        data.get("tanggal").and_then(|x| x.as_str()).unwrap_or("-")
    );
    let bytes = match pdf::render(&judul, &nama, &baris) {
        Ok(b) => b,
        Err(e) => return http::json(500, json!({"error": e})),
    };
    let cap = time::now_local(&tz).format("%Y%m%d_%H%M%S").to_string();
    pdf_response(bytes, &format!("laporan_pnl_{cap}.pdf"))
}

pub async fn export_audit_pdf(State(st): St, kasir: Kasir, Query(q): Query<LogQuery>) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let data = log_audit::logs(&st, 500, q.filter.as_deref().unwrap_or(""), "");
    let mut baris = Vec::new();
    if let Some(rows) = data.get("logs").and_then(|d| d.as_array()) {
        for r in rows {
            baris.push(format!(
                "{} | {} | {} | {}",
                r.get("timestamp").and_then(|x| x.as_str()).unwrap_or("-"),
                r.get("user").and_then(|x| x.as_str()).unwrap_or("-"),
                r.get("action").and_then(|x| x.as_str()).unwrap_or("-"),
                r.get("detail").and_then(|x| x.as_str()).unwrap_or(""),
            ));
        }
    }
    let nama =
        crate::services::settings::settings_service::get_or(&st, "warnet_title", "TMBilling").await;
    let bytes = match pdf::render("Audit Log Sistem", &nama, &baris) {
        Ok(b) => b,
        Err(e) => return http::json(500, json!({"error": e})),
    };
    let tz = crate::services::settings::settings_service::active_timezone(&st).await;
    let cap = time::now_local(&tz).format("%Y%m%d_%H%M%S").to_string();
    pdf_response(bytes, &format!("audit_log_{cap}.pdf"))
}
