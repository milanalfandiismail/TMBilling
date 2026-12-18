use axum::http::StatusCode;
use serde_json::json;

use crate::fixtures::{buka_guest, hitung, siapkan};
use crate::support::{admin_session, send, state};

#[tokio::test]
async fn refund_paket_memotong_durasi_dan_menandai_refund() {
    let (_dir, st) = state("refund").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc_id) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;
    let transaksi_id = hitung(
        &st,
        "SELECT id FROM transaksi WHERE sesi_id = ? AND jenis = 'beli_paket_guest'",
        sesi_id,
    )
    .await;

    let reply = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/refund-paket",
        &cookies,
        Some(&csrf),
        Some(json!({ "sesi_id": sesi_id, "transaksi_id": transaksi_id })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let durasi = hitung(
        &st,
        "SELECT durasi_beli_menit FROM sesi WHERE id = ?",
        sesi_id,
    )
    .await;
    assert_eq!(durasi, 0);
    let refunded = hitung(
        &st,
        "SELECT is_refunded FROM transaksi WHERE id = ?",
        transaksi_id,
    )
    .await;
    assert_eq!(refunded, 1);
    let menit = hitung(
        &st,
        "SELECT menit FROM transaksi WHERE sesi_id = ? AND jenis = 'refund_paket'",
        sesi_id,
    )
    .await;
    assert_eq!(menit, -60);
}

#[tokio::test]
async fn blackout_deteksi_lalu_tutup_tanpa_kompensasi() {
    let (_dir, st) = state("blackout").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc_id) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;

    // Sesi mulai 20 menit lalu, heartbeat terakhir 10 menit lalu → sisa audit 50 menit.
    sqlx::query(
        "UPDATE sesi SET mulai_pada = datetime('now', '-20 minutes'), \
         last_sync = datetime('now', '-10 minutes') WHERE id = ?",
    )
    .bind(sesi_id)
    .execute(&st.pool)
    .await
    .unwrap();

    let deteksi = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/blackout/deteksi",
        &cookies,
        Some(&csrf),
        Some(json!({ "threshold_menit": 5 })),
    )
    .await;
    assert_eq!(deteksi.status, StatusCode::OK, "{}", deteksi.body);
    assert_eq!(deteksi.json()["total"].as_i64(), Some(1));
    let (suspect, sisa) = sqlx::query_as::<_, (i64, i64)>(
        "SELECT is_blackout_suspect, sisa_menit_saat_mati FROM sesi WHERE id = ?",
    )
    .bind(sesi_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();
    assert_eq!(suspect, 1, "suspect={suspect} sisa={sisa}");
    assert!((49..=50).contains(&sisa), "sisa={sisa}");

    let tutup = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/blackout/resolve/guest/tutup/{sesi_id}"),
        &cookies,
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(tutup.status, StatusCode::OK, "{}", tutup.body);
    let resolved = hitung(
        &st,
        "SELECT is_blackout_resolved FROM sesi WHERE id = ?",
        sesi_id,
    )
    .await;
    assert_eq!(resolved, 1);
}

#[tokio::test]
async fn kandidat_blackout_mengabaikan_sesi_admin() {
    let (_dir, st) = state("blackout_admin").await;
    let grup_id: i64 =
        sqlx::query_scalar("INSERT INTO grup (nama) VALUES ('reguler') RETURNING id")
            .fetch_one(&st.pool)
            .await
            .unwrap();
    for (idx, tipe) in ["guest", "member", "admin"].into_iter().enumerate() {
        // Satu PC hanya boleh punya satu sesi aktif; tiap tipe diberi PC sendiri.
        let kode = format!("PC-BA{}", idx + 1);
        let pc_id: i64 = sqlx::query_scalar(
            "INSERT INTO pc (kode, nama, grup_id) VALUES (?, ?, ?) RETURNING id",
        )
        .bind(&kode)
        .bind(&kode)
        .bind(grup_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO sesi (tipe, pc_id, nama_guest, status, mulai_pada, last_sync, \
             durasi_beli_menit, is_afk, is_blackout_suspect, is_blackout_resolved) \
             VALUES (?, ?, ?, 'aktif', '2026-01-01 08:00:00', '2026-01-01 08:00:00', 60, 0, 0, 0)",
        )
        .bind(tipe)
        .bind(pc_id)
        .bind(format!("uji-{tipe}"))
        .execute(&st.pool)
        .await
        .unwrap();
    }

    let kandidat =
        tmbilling_server::repositories::sesi::stale_aktif(&st.pool, "2026-01-01 09:00:00")
            .await
            .unwrap();
    assert_eq!(
        kandidat.len(),
        2,
        "hanya guest & member yang jadi kandidat blackout"
    );
    assert!(kandidat.iter().all(|s| s.tipe != "admin"));
}
