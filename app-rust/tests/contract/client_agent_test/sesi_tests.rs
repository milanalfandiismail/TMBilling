use axum::http::StatusCode;
use serde_json::json;

use super::support::{kirim, seed_pc, state, KUNCI};

#[tokio::test]
async fn status_sesi_aktif_dan_heartbeat_ditahan() {
    let (_dir, st) = state("aurora").await;
    let pc_id = seed_pc(&st).await;
    let paket_id: i64 = sqlx::query_scalar(
        "INSERT INTO paket (nama, durasi_menit, harga, kadaluarsa_hari, grup_id, aktif) \
         VALUES ('Paket 60', 60, 8000, 30, (SELECT grup_id FROM pc WHERE id = ?), 1) RETURNING id",
    )
    .bind(pc_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();
    tmbilling_server::services::sesi::sesi_service::buka_guest(
        &st,
        Some("PC-01"),
        Some(paket_id),
        Some("Guest"),
        "kasir1",
        Some("Tunai"),
    )
    .await
    .unwrap();
    let reply = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/status",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK);
    let body = reply.json();
    assert_eq!(body["status"], json!("aktif"));
    assert_eq!(body["pc_kode"], json!("PC-01"));
    assert!(body["sisa_waktu"].as_i64().unwrap() >= 59);
    let detik = body["sisa_detik"].as_i64().unwrap();
    assert!(detik > 59 * 60 && detik <= 60 * 60, "sisa_detik={detik}");
    let mulai = body["mulai"].as_str().expect("mulai");
    assert_eq!(mulai.len(), 5, "mulai={mulai}");
    let db_mulai: String = sqlx::query_scalar("SELECT mulai_pada FROM sesi WHERE pc_id = ?")
        .bind(pc_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    let harap = tmbilling_server::utils::time::format_clock(
        tmbilling_server::utils::time::parse_dt(&db_mulai).unwrap(),
        &st.cfg.timezone,
    );
    assert_eq!(mulai, harap);
    let pertama: String = sqlx::query_scalar("SELECT last_sync FROM sesi WHERE pc_id = ?")
        .bind(pc_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert!(!pertama.is_empty());
    let _ = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/status",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1"})),
    )
    .await;
    let kedua: String = sqlx::query_scalar("SELECT last_sync FROM sesi WHERE pc_id = ?")
        .bind(pc_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(pertama, kedua);
}
