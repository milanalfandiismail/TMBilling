use axum::http::StatusCode;
use serde_json::json;

use super::support::{kirim, seed_pc, state, KUNCI};

#[tokio::test]
async fn api_key_salah_ditolak_dan_dicatat() {
    let (_dir, st) = state("apikey").await;
    let reply = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/status",
        Some("salah"),
        Some(json!({})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
    assert!(reply.json()["error"]
        .as_str()
        .unwrap()
        .contains("API Key tidak valid"));
    assert!(st.mismatch.is_mismatch("127.0.0.1"));
}

#[tokio::test]
async fn identify_mendaftarkan_mac_kosong() {
    let (_dir, st) = state("identify").await;
    seed_pc(&st).await;
    let reply = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/identify",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1", "mac_address": "aa:bb:cc:dd:ee:ff"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK);
    let body = reply.json();
    assert_eq!(body["valid"], json!(true));
    assert_eq!(body["pc_kode"], json!("PC-01"));
    let mac: String = sqlx::query_scalar("SELECT mac_address FROM pc WHERE kode = 'PC-01'")
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(mac, "AA:BB:CC:DD:EE:FF");
}

#[tokio::test]
async fn status_pc_tidak_dikenal() {
    let (_dir, st) = state("unknown").await;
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
    assert_eq!(body["status"], json!("kosong"));
    assert_eq!(body["message"], json!("PC tidak dikenal"));
}

#[tokio::test]
async fn perintah_cepat_fifo() {
    let (_dir, st) = state("fifo").await;
    let pc_id = seed_pc(&st).await;
    st.commands.fast.push(pc_id, "vnc_start");
    st.commands.fast.push(pc_id, "vnc_stop");
    let satu = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/fast_poll",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1"})),
    )
    .await;
    assert_eq!(satu.json()["command"], json!("vnc_start"));
    let dua = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/fast_poll",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1"})),
    )
    .await;
    assert_eq!(dua.json()["command"], json!("vnc_stop"));
}

#[tokio::test]
async fn status_member_membawa_data_profil() {
    let (_dir, st) = state("profil").await;
    let pc_id = seed_pc(&st).await;
    let kadaluarsa = (chrono::Utc::now() + chrono::Duration::hours(24))
        .format("%Y-%m-%d %H:%M:%S")
        .to_string();
    sqlx::query(
        "INSERT INTO member (username, password_hash, nama_lengkap, email, no_hp, grup_id, aktif, \
         dibuat_pada, waktu_tersimpan, kadaluarsa_pada) \
         VALUES ('budi', 'x', 'Budi', 'budi@warnet.id', '081234567890', \
         (SELECT grup_id FROM pc WHERE id = ?), 1, '2026-11-01 10:00:00', 600, ?)",
    )
    .bind(pc_id)
    .bind(kadaluarsa)
    .execute(&st.pool)
    .await
    .unwrap();
    tmbilling_server::services::sesi::sesi_service::buka_member(
        &st,
        Some("PC-01"),
        Some("budi"),
        "kasir1",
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
    let m = &body["member"];
    assert_eq!(m["nama_lengkap"], json!("Budi"));
    assert_eq!(m["email"], json!("budi@warnet.id"));
    assert_eq!(m["no_hp"], json!("081234567890"));
    assert!(m["kadaluarsa_pada_display"].is_string(), "member={m}");
    assert!(m["dibuat_pada_display"].is_string(), "member={m}");
}

#[tokio::test]
async fn vnc_ready_mencatat_hasil_dan_stopped_menghapus() {
    let (_dir, st) = state("vnc_registry").await;
    let pc_id = seed_pc(&st).await;
    let siap = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/vnc_ready",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1", "ready": true})),
    )
    .await;
    assert_eq!(siap.status, StatusCode::OK, "{}", siap.body);
    assert_eq!(st.vnc.poll(pc_id), Some(Ok(())));

    let gagal = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/vnc_ready",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1", "ready": false, "error": "TightVNC mati"})),
    )
    .await;
    assert_eq!(gagal.status, StatusCode::OK, "{}", gagal.body);
    assert_eq!(st.vnc.poll(pc_id), Some(Err("TightVNC mati".to_string())));

    let stop = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/vnc_stopped",
        Some(KUNCI),
        Some(json!({"ip_address": "127.0.0.1"})),
    )
    .await;
    assert_eq!(stop.status, StatusCode::OK, "{}", stop.body);
    assert_eq!(st.vnc.poll(pc_id), None);
}
