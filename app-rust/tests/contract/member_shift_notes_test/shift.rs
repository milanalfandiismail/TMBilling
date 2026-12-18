use super::support::*;
use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn shift_wajib_sebelum_layani_transaksi() {
    let (_dir, st) = state("shift").await;
    let (kasir_cookie, kasir_csrf) = sesi_kasir(st.clone()).await;

    let tanpa_shift = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/member/1",
        &kasir_cookie,
        None,
        None,
    )
    .await;
    assert_eq!(
        tanpa_shift.status,
        StatusCode::BAD_REQUEST,
        "{}",
        tanpa_shift.body
    );
    assert!(tanpa_shift.body.contains("Harap buka shift"));

    let buka = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/shift/start",
        &kasir_cookie,
        Some(&kasir_csrf),
        Some(json!({"modal_awal": 100000})),
    )
    .await;
    assert_eq!(buka.status, StatusCode::CREATED, "{}", buka.body);
    assert_eq!(buka.json()["shift"]["status"], "AKTIF");

    let aktif = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/shift/active",
        &kasir_cookie,
        None,
        None,
    )
    .await;
    assert_eq!(aktif.status, StatusCode::OK, "{}", aktif.body);
    assert_eq!(aktif.json()["shift"]["modal_awal"].as_i64(), Some(100000));

    let tutup = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/shift/end",
        &kasir_cookie,
        Some(&kasir_csrf),
        Some(json!({"uang_fisik": 100000, "catatan": "tutup"})),
    )
    .await;
    assert_eq!(tutup.status, StatusCode::OK, "{}", tutup.body);
    let result = &tutup.json()["result"];
    assert_eq!(result["selisih"].as_i64(), Some(0), "{result}");
    assert_eq!(result["status"], "SELESAI");
}
