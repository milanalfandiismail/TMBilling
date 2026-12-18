use axum::extract::{Query, State};
use axum::response::Response;
use std::sync::Arc;

use super::helpers::{csv_escape, csv_response, kasir_filter, salah};
use super::params::LaporanQuery;
use crate::middleware::auth::Kasir;
use crate::services::report::report_service as rep;
use crate::state::AppState;
use crate::utils::time;

type St = State<Arc<AppState>>;

pub async fn export_billing_csv(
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
    let mut lines = vec!["No Nota,Tanggal,PC,Member,Kasir,Metode,Jenis,Jumlah".to_string()];
    if let Some(rows) = data.get("data").and_then(|d| d.as_array()) {
        for r in rows {
            let s = |k: &str| r.get(k).and_then(|x| x.as_str()).unwrap_or("");
            let jumlah = r.get("jumlah").and_then(|x| x.as_i64()).unwrap_or(0);
            lines.push(format!(
                "{},{},{},{},{},{},{},{}",
                csv_escape(s("no_nota")),
                csv_escape(s("tanggal")),
                csv_escape(s("pc_kode")),
                csv_escape(s("member")),
                csv_escape(s("kasir")),
                csv_escape(s("metode_pembayaran")),
                csv_escape(s("jenis")),
                jumlah
            ));
        }
    }
    let tz = crate::services::settings::settings_service::active_timezone(&st).await;
    let cap = time::now_local(&tz).format("%Y%m%d_%H%M%S").to_string();
    csv_response(lines.join("\r\n"), &format!("laporan_billing_{cap}.csv"))
}

pub async fn export_kantin_csv(
    State(st): St,
    kasir: Kasir,
    Query(q): Query<LaporanQuery>,
) -> Response {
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
    let mut lines = vec!["No Nota,Tanggal,PC,Kasir,Metode,Status,Total".to_string()];
    if let Some(rows) = data.get("data").and_then(|d| d.as_array()) {
        for r in rows {
            let s = |k: &str| r.get(k).and_then(|x| x.as_str()).unwrap_or("");
            let total = r.get("total").and_then(|x| x.as_i64()).unwrap_or(0);
            lines.push(format!(
                "{},{},{},{},{},{},{}",
                csv_escape(s("no_nota")),
                csv_escape(s("tanggal")),
                csv_escape(s("pc_kode")),
                csv_escape(s("kasir")),
                csv_escape(s("metode_pembayaran")),
                csv_escape(s("status")),
                total
            ));
        }
    }
    let tz = crate::services::settings::settings_service::active_timezone(&st).await;
    let cap = time::now_local(&tz).format("%Y%m%d_%H%M%S").to_string();
    csv_response(lines.join("\r\n"), &format!("laporan_kantin_{cap}.csv"))
}
