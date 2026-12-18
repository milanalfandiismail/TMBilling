//! Test jalur uang terpadu: buka guest → tambah waktu batch → tutup.
//!
//! Memastikan setiap langkah mencatat tepat satu transaksi dengan nilai yang
//! benar, dan total pendapatan satu sesi konsisten.

use axum::http::StatusCode;
use serde_json::json;

#[path = "money_flow_test/support.rs"]
mod support;

use support::{admin_session, send, siapkan, state};

#[tokio::test]
async fn alur_uang_guest_tercatat_konsisten() {
    let (_dir, st) = state("alur").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc) = siapkan(st.clone(), &cookies, &csrf).await;

    // 1. Buka sesi guest: satu transaksi Rp 8.000.
    let buka = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/buka-guest",
        &cookies,
        Some(&csrf),
        Some(json!({
            "pc_kode": "PC-01", "paket_id": paket_id, "nama_guest": "Budi",
            "metode_pembayaran": "Tunai"
        })),
    )
    .await;
    assert_eq!(buka.status, StatusCode::CREATED, "{}", buka.body);
    let sesi_id = buka.json()["sesi_id"].as_i64().unwrap();

    // 2. Tambah waktu batch 2 paket: transaksi Rp 16.000.
    let tambah = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/tambah-waktu-batch",
        &cookies,
        Some(&csrf),
        Some(json!({
            "sesi_ids": [sesi_id],
            "selections": [{"paket_id": paket_id, "qty": 2}],
            "metode_pembayaran": "Tunai",
            "client_request_id": "money-flow-1"
        })),
    )
    .await;
    assert_eq!(tambah.status, StatusCode::OK, "{}", tambah.body);

    // 3. Tutup sesi: status selesai, tidak menambah pendapatan.
    let tutup = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/sesi/tutup/{sesi_id}"),
        &cookies,
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(tutup.status, StatusCode::OK, "{}", tutup.body);

    let status: String = sqlx::query_scalar("SELECT status FROM sesi WHERE id = ?")
        .bind(sesi_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(status, "selesai");

    let total: i64 =
        sqlx::query_scalar("SELECT COALESCE(SUM(jumlah), 0) FROM transaksi WHERE sesi_id = ?")
            .bind(sesi_id)
            .fetch_one(&st.pool)
            .await
            .unwrap();
    assert_eq!(total, 24_000, "total pendapatan sesi harus 8.000 + 16.000");

    let baris: Vec<(String, i64)> =
        sqlx::query_as("SELECT jenis, jumlah FROM transaksi WHERE sesi_id = ? ORDER BY id")
            .bind(sesi_id)
            .fetch_all(&st.pool)
            .await
            .unwrap();
    assert!(
        baris
            .iter()
            .any(|(j, n)| j == "beli_paket_guest" && *n == 8_000),
        "{baris:?}"
    );
    assert!(
        baris
            .iter()
            .any(|(j, n)| j == "tambah_waktu_guest" && *n == 16_000),
        "{baris:?}"
    );
}
