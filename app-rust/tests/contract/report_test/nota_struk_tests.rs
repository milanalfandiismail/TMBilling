use axum::http::StatusCode;

use super::support::{admin, kirim, seed_transaksi, state};

#[tokio::test]
async fn nota_paket_tidak_boleh_dihapus() {
    let (_dir, st) = state("hapus").await;
    let (cookies, _uid) = admin(&st).await;
    let id = seed_transaksi(&st).await;

    let reply = kirim(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/report/transaksi/{id}"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);
    assert!(
        reply.body.contains("Gunakan Refund"),
        "pesan: {}",
        reply.body
    );
}

#[tokio::test]
async fn struk_tidak_ada_404() {
    let (_dir, st) = state("struk").await;
    let (cookies, _uid) = admin(&st).await;
    let reply = kirim(
        st.clone(),
        "GET",
        "/api/v1/kasir/report/struk/999999",
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::NOT_FOUND, "{}", reply.body);
}

#[tokio::test]
async fn struk_memuat_meta_warnet() {
    let (_dir, st) = state("struk2").await;
    let (cookies, _uid) = admin(&st).await;
    let id = seed_transaksi(&st).await;
    let reply = kirim(
        st.clone(),
        "GET",
        &format!("/api/v1/kasir/report/struk/{id}"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let body = reply.json();
    assert_eq!(body["no_nota"], "TM-uji-001", "{}", body);
    assert_eq!(body["nama_pelanggan"], "Guest", "{}", body);
    assert!(body["warnet_title"].is_string(), "{}", body);
}
