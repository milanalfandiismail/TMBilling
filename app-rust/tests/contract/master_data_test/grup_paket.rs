use axum::http::StatusCode;
use serde_json::json;

use super::common::{send, state};
use super::fixtures::{admin_session, buat_grup, buat_paket, buat_pc};
#[tokio::test]
async fn arsip_grup_menonaktifkan_paket_dan_pc() {
    let (_dir, st) = state("arsip_grup").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let grup_id = buat_grup(st.clone(), &cookies, &csrf, "vip").await;
    let paket_id = buat_paket(st.clone(), &cookies, &csrf, "Paket VIP", "vip").await;
    let pc_id = buat_pc(st.clone(), &cookies, &csrf, "PC-1", "192.168.1.10").await;

    let reply = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/grup/{grup_id}/archive"),
        &cookies,
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);

    for (tabel, id) in [("paket", paket_id), ("pc", pc_id)] {
        let aktif: i64 = sqlx::query_scalar(&format!("SELECT aktif FROM {tabel} WHERE id = ?"))
            .bind(id)
            .fetch_one(&st.pool)
            .await
            .unwrap();
        assert_eq!(aktif, 0, "{tabel} ikut terarsip");
    }
}

#[tokio::test]
async fn hapus_paket_butuh_konfirmasi_nama() {
    let (_dir, st) = state("hapus_paket").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    buat_grup(st.clone(), &cookies, &csrf, "reguler").await;
    let paket_id = buat_paket(st.clone(), &cookies, &csrf, "Paket Pagi", "reguler").await;

    let reply = send(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/paket/{paket_id}"),
        &cookies,
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);

    let reply = send(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/paket/{paket_id}"),
        &cookies,
        Some(&csrf),
        Some(json!({ "confirm": "paket pagi" })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
}

#[tokio::test]
async fn paket_dengan_grup_tidak_ada_ditolak() {
    let (_dir, st) = state("paket_grup").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/paket/",
        &cookies,
        Some(&csrf),
        Some(json!({ "nama": "Paket Hantu", "durasi_menit": 30, "harga": 1000, "grup": "hilang" })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);
}
