use axum::http::StatusCode;
use serde_json::json;

use super::support::{admin, kirim, seed_transaksi, state};

#[tokio::test]
async fn log_clear_tanpa_arsip() {
    let (_dir, st) = state("log").await;
    let (cookies, _uid) = admin(&st).await;
    let reply = kirim(
        st.clone(),
        "POST",
        "/api/v1/kasir/report/log/clear",
        Some(json!({"archive": false})),
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let body = reply.json();
    assert_eq!(body["success"], true);
    // Logger global per proses (OnceLock): berkas hidup di direktori test pertama
    // yang menginisialisasinya, jadi cukup pastikan pembersihan melaporkan sukses.
    assert_eq!(body["data"]["success"], true, "{body}");
}

#[tokio::test]
async fn export_billing_pdf() {
    let (_dir, st) = state("pdf").await;
    let (cookies, _uid) = admin(&st).await;
    seed_transaksi(&st).await;
    let reply = kirim(
        st.clone(),
        "GET",
        "/api/v1/kasir/report/export/billing",
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    assert!(
        reply.body.starts_with("%PDF"),
        "keluaran bukan PDF: {}",
        &reply.body[..20.min(reply.body.len())]
    );
}
