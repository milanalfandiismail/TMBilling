//! Kontrak operasional: backup, restore, statistik DB, migrasi, IP whitelist.

#[path = "ops_test/support.rs"]
mod support;

use support::*;

use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn backup_manual_lalu_list_dan_hapus() {
    let (_dir, st) = state("backup").await;
    let sesi = admin(&st).await;
    let r = kirim(
        st.clone(),
        "POST",
        "/api/v1/kasir/backup/trigger",
        None,
        &sesi,
    )
    .await;
    assert_eq!(r.status, StatusCode::ACCEPTED, "{}", r.body);
    let daftar = tunggu_backup(&st, &sesi, 1).await;
    let nama = daftar[0]["filename"].as_str().unwrap().to_string();
    assert!(nama.starts_with("manual_backup_"), "{nama}");
    assert!(nama.ends_with(".zip"), "{nama}");
    let r = kirim(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/backup/delete/{nama}"),
        None,
        &sesi,
    )
    .await;
    assert_eq!(r.status, StatusCode::OK, "{}", r.body);
    assert!(r.json()["success"].as_bool().unwrap());
}

#[tokio::test]
async fn statistik_database_tersedia() {
    let (_dir, st) = state("stats").await;
    let sesi = admin(&st).await;
    let r = kirim(
        st.clone(),
        "GET",
        "/api/v1/kasir/settings/database/stats",
        None,
        &sesi,
    )
    .await;
    assert_eq!(r.status, StatusCode::OK, "{}", r.body);
    let stats = &r.json()["stats"];
    assert!(stats["db_size_bytes"].as_i64().unwrap() > 0);
    assert!(stats["rows"]["pc"].as_i64().is_some());
}

#[tokio::test]
async fn ip_whitelist_tambah_toggle_dan_status() {
    let (_dir, st) = state("whitelist").await;
    let sesi = admin(&st).await;
    let kosong = kirim(
        st.clone(),
        "POST",
        "/api/v1/kasir/settings/ip-whitelist",
        Some(json!({"ip": ""})),
        &sesi,
    )
    .await;
    assert_eq!(kosong.status, StatusCode::BAD_REQUEST);
    assert_eq!(kosong.json()["error"], "IP address diperlukan.");
    let r = kirim(
        st.clone(),
        "POST",
        "/api/v1/kasir/settings/ip-whitelist",
        Some(json!({"ip": "10.10.10.10"})),
        &sesi,
    )
    .await;
    assert_eq!(r.status, StatusCode::OK, "{}", r.body);
    let entries = r.json()["entries"].as_array().cloned().unwrap_or_default();
    assert!(entries
        .iter()
        .any(|e| e["ip"].as_str() == Some("10.10.10.10")));
    let r = kirim(
        st.clone(),
        "POST",
        "/api/v1/kasir/settings/ip-whitelist/toggle",
        Some(json!({"enabled": true})),
        &sesi,
    )
    .await;
    assert_eq!(r.status, StatusCode::OK, "{}", r.body);
    assert!(r.json()["enabled"].as_bool().unwrap());
}
