use axum::http::StatusCode;
use serde_json::json;

use super::support::{kirim, seed_pc, state, KUNCI};

#[tokio::test]
async fn kasir_boleh_login_admin_dan_role_asli_dibalas() {
    let (_dir, st) = state("adminlogin").await;
    seed_pc(&st).await;
    let hash = tmbilling_server::models::user::hash_password("rahasia123");
    for (username, role) in [("kasir1", "kasir"), ("admin1", "admin")] {
        sqlx::query(
            "INSERT INTO user (username, password_hash, nama_lengkap, role, aktif) \
             VALUES (?, ?, ?, ?, 1)",
        )
        .bind(username)
        .bind(&hash)
        .bind(format!("Nama {username}"))
        .bind(role)
        .execute(&st.pool)
        .await
        .unwrap();
    }
    let body = json!({
        "ip_address": "127.0.0.1",
        "mac_address": "aa:bb:cc:dd:ee:ff",
        "username": "kasir1",
        "password": "rahasia123",
        "role": "admin",
    });
    let reply = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/admin-login",
        Some(KUNCI),
        Some(body.clone()),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK);
    assert_eq!(reply.json()["user"]["role"], json!("kasir"));

    let salah = kirim(
        st.clone(),
        "POST",
        "/api/v1/public/client/admin-login",
        Some(KUNCI),
        Some(json!({
            "ip_address": "127.0.0.1",
            "mac_address": "aa:bb:cc:dd:ee:ff",
            "username": "admin1",
            "password": "salah",
        })),
    )
    .await;
    assert_eq!(salah.status, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn paket_update_404_saat_file_belum_ada() {
    let (_dir, st) = state("update_kosong").await;
    let reply = kirim(
        st,
        "GET",
        "/api/v1/public/client/update.exe",
        Some(KUNCI),
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::NOT_FOUND);
    assert!(reply.json()["error"]
        .as_str()
        .unwrap()
        .contains("belum tersedia"));
}

#[tokio::test]
async fn paket_update_mengirim_biner_dari_folder_root() {
    let (dir, st) = state("update_ada").await;
    let paket = dir.0.join("client-update");
    std::fs::create_dir_all(&paket).unwrap();
    std::fs::write(paket.join("TMBilling.exe"), b"exe-baru").unwrap();
    let reply = kirim(
        st,
        "GET",
        "/api/v1/public/client/update.exe",
        Some(KUNCI),
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK);
    assert_eq!(
        reply.headers.get("content-type").unwrap(),
        "application/octet-stream"
    );
    assert_eq!(reply.body, "exe-baru");
}

#[tokio::test]
async fn paket_update_menolak_tanpa_api_key() {
    let (_dir, st) = state("update_tanpa_key").await;
    let reply = kirim(st, "GET", "/api/v1/public/client/update.exe", None, None).await;
    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
}
