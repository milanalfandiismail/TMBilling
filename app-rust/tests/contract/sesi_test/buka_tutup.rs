use axum::http::StatusCode;
use serde_json::Value;

use crate::fixtures::{buka_guest, hitung, siapkan};
use crate::support::{admin_session, send, state};

#[tokio::test]
async fn buka_guest_lalu_tutup_mencatat_transaksi() {
    let (_dir, st) = state("buka_tutup").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc_id) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, v) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;

    assert_eq!(v["sisa_menit"].as_i64(), Some(60));
    assert_eq!(v["token_sesi"].as_str().unwrap().len(), 64);
    let jumlah = hitung(
        &st,
        "SELECT jumlah FROM transaksi WHERE sesi_id = ? AND jenis = 'beli_paket_guest'",
        sesi_id,
    )
    .await;
    assert_eq!(jumlah, 8000);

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
    let notul: i64 = hitung(
        &st,
        "SELECT COUNT(*) FROM transaksi WHERE sesi_id = ? AND jenis = 'tutup_sesi'",
        sesi_id,
    )
    .await;
    assert_eq!(notul, 1);
}

#[tokio::test]
async fn dashboard_pc_menyertakan_sisa_menit_sesi() {
    let (_dir, st) = state("dash_sisa").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc_id) = siapkan(st.clone(), &cookies, &csrf).await;
    buka_guest(st.clone(), &cookies, &csrf, paket_id).await;

    let reply = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/dashboard/pc",
        &cookies,
        None,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let v: Value = serde_json::from_str(&reply.body).unwrap();
    let sesi = &v["pc_list"][0]["sesi_detail"];
    assert_eq!(sesi["sisa_menit"].as_i64(), Some(60));
    assert_eq!(sesi["durasi_beli_menit"].as_i64(), Some(60));
    assert!(sesi["mulai_pada"].as_str().is_some());
}
