use axum::http::StatusCode;
use serde_json::json;

use crate::fixtures::{buka_guest, hitung, siapkan};
use crate::support::{admin_session, send, state};

#[tokio::test]
async fn tambah_waktu_batch_menambah_durasi_sekali_commit() {
    let (_dir, st) = state("tambah").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc_id) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;

    let reply = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/tambah-waktu-batch",
        &cookies,
        Some(&csrf),
        Some(json!({
            "sesi_ids": [sesi_id],
            "selections": [{"paket_id": paket_id, "qty": 2}],
            "metode_pembayaran": "Tunai",
            "client_request_id": "req-tambah-1"
        })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let durasi = hitung(
        &st,
        "SELECT durasi_beli_menit FROM sesi WHERE id = ?",
        sesi_id,
    )
    .await;
    assert_eq!(durasi, 180);
    let menit = hitung(
        &st,
        "SELECT menit FROM transaksi WHERE sesi_id = ? AND jenis = 'tambah_waktu_guest'",
        sesi_id,
    )
    .await;
    assert_eq!(menit, 120);

    // Idempotensi: permintaan dengan kunci sama ditolak.
    let ulang = send(
        st,
        "POST",
        "/api/v1/kasir/sesi/tambah-waktu-batch",
        &cookies,
        Some(&csrf),
        Some(json!({
            "sesi_ids": [sesi_id],
            "selections": [{"paket_id": paket_id, "qty": 2}],
            "client_request_id": "req-tambah-1"
        })),
    )
    .await;
    assert_eq!(ulang.status, StatusCode::BAD_REQUEST, "{}", ulang.body);
}

#[tokio::test]
async fn tambah_waktu_batch_banyak_sesi_memakai_selections() {
    let (_dir, st) = state("tambah_banyak").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc_id) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_a, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;

    let pc2 = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/pc/",
        &cookies,
        Some(&csrf),
        Some(json!({
            "kode": "PC-02", "nama": "PC-02", "ip_address": "192.168.1.11", "grup": "vip"
        })),
    )
    .await;
    assert_eq!(pc2.status, StatusCode::CREATED, "{}", pc2.body);
    let guest2 = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/buka-guest",
        &cookies,
        Some(&csrf),
        Some(json!({
            "pc_kode": "PC-02", "paket_id": paket_id, "nama_guest": "Sari",
            "metode_pembayaran": "Tunai"
        })),
    )
    .await;
    assert_eq!(guest2.status, StatusCode::CREATED, "{}", guest2.body);
    let sesi_b = guest2.json()["sesi_id"].as_i64().unwrap();

    let reply = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/tambah-waktu-batch",
        &cookies,
        Some(&csrf),
        Some(json!({
            "sesi_ids": [sesi_a, sesi_b],
            "selections": [{"paket_id": paket_id, "qty": 2}],
            "metode_pembayaran": "Tunai",
            "client_request_id": "req-banyak-1"
        })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    for id in [sesi_a, sesi_b] {
        let durasi = hitung(&st, "SELECT durasi_beli_menit FROM sesi WHERE id = ?", id).await;
        assert_eq!(durasi, 180);
    }
}

#[tokio::test]
async fn tambah_waktu_bersamaan_tidak_kehilangan_durasi() {
    let (_dir, st) = state("tambah_race").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc_id) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;

    let kirim = |req: &'static str| {
        let st = st.clone();
        let cookies = cookies.clone();
        let csrf = csrf.clone();
        async move {
            send(
                st,
                "POST",
                "/api/v1/kasir/sesi/tambah-waktu-batch",
                &cookies,
                Some(&csrf),
                Some(json!({
                    "sesi_ids": [sesi_id],
                    "selections": [{"paket_id": paket_id, "qty": 1}],
                    "metode_pembayaran": "Tunai",
                    "client_request_id": req
                })),
            )
            .await
        }
    };

    let (a, b) = tokio::join!(kirim("race-a"), kirim("race-b"));
    assert_eq!(a.status, StatusCode::OK, "{}", a.body);
    assert_eq!(b.status, StatusCode::OK, "{}", b.body);

    let durasi = hitung(
        &st,
        "SELECT durasi_beli_menit FROM sesi WHERE id = ?",
        sesi_id,
    )
    .await;
    assert_eq!(
        durasi, 180,
        "satu tambahan hilang saat dua permintaan bersamaan"
    );
    let menit = hitung(
        &st,
        "SELECT COALESCE(SUM(menit), 0) FROM transaksi WHERE sesi_id = ? AND jenis = 'tambah_waktu_guest'",
        sesi_id,
    )
    .await;
    assert_eq!(menit, 120);
}
