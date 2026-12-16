use super::request::{cookies_of, kirim, KUNCI};
use axum::http::StatusCode;
use serde_json::json;
use std::path::PathBuf;
use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::state::AppState;

pub struct TempDir(PathBuf);

impl TempDir {
    fn new(tag: &str) -> Self {
        let mut path = std::env::temp_dir();
        path.push(format!(
            "tm_device_{tag}_{}_{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        std::fs::create_dir_all(&path).unwrap();
        Self(path)
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

pub async fn state(tag: &str) -> (TempDir, Arc<AppState>) {
    let dir = TempDir::new(tag);
    let cfg = Config::load(&dir.0).unwrap();
    let st = Arc::new(AppState::new(cfg).await.unwrap());
    tmbilling_server::services::settings::settings_service::set(
        &st,
        "ip_whitelist_enabled",
        "false",
    )
    .await
    .unwrap();
    tmbilling_server::services::settings::settings_service::set(&st, "client_api_key", KUNCI)
        .await
        .unwrap();
    (dir, st)
}

pub async fn admin(state: &Arc<AppState>) -> (Vec<String>, i64) {
    let csrf_reply = kirim(state.clone(), "GET", "/kasir/login", None, &[], None).await;
    let csrf = cookies_of(&csrf_reply)
        .into_iter()
        .find(|c| c.starts_with("csrf_token="))
        .unwrap()
        .trim_start_matches("csrf_token=")
        .to_string();
    sqlx::query("UPDATE user SET password_hash = ? WHERE username = 'admin'")
        .bind(tmbilling_server::models::user::hash_password("rahasia123"))
        .execute(&state.pool)
        .await
        .unwrap();
    let reply = kirim(
        state.clone(),
        "POST",
        "/api/v1/kasir/auth/login",
        Some(json!({"username": "admin", "password": "rahasia123"})),
        &[format!("csrf_token={csrf}")],
        Some(&csrf),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "login admin: {}", reply.body);
    let cookies = cookies_of(&reply);
    let uid: i64 = sqlx::query_scalar("SELECT id FROM user WHERE username = 'admin'")
        .fetch_one(&state.pool)
        .await
        .unwrap();
    let mut cookies = cookies;
    let csrf_cookie = csrf.clone();
    cookies.push(format!("csrf_token={csrf_cookie}"));
    (cookies, uid)
}

pub async fn buka_shift(state: &Arc<AppState>, kasir_id: i64) {
    sqlx::query(
        "INSERT INTO shift_record (kasir_id, waktu_mulai, modal_awal, total_billing, total_kantin, status) \
         VALUES (?, ?, 0, 0, 0, 'AKTIF')",
    )
    .bind(kasir_id)
    .bind(tmbilling_server::utils::time::db_str(
        tmbilling_server::utils::time::now_db(),
    ))
    .execute(&state.pool)
    .await
    .unwrap();
}

pub async fn seed_pc(state: &Arc<AppState>) -> i64 {
    let grup_id: i64 = sqlx::query_scalar(
        "INSERT INTO grup (nama, warna, keterangan, aktif) VALUES ('reguler', '#888888', '', 1) RETURNING id",
    )
    .fetch_one(&state.pool)
    .await
    .unwrap();
    sqlx::query(
        "INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif, is_admin_mode, pos_x, pos_y) \
         VALUES ('PC-01', 'PC 01', '127.0.0.1', '', ?, 1, 0, -1, -1)",
    )
    .bind(grup_id)
    .execute(&state.pool)
    .await
    .unwrap();
    sqlx::query_scalar("SELECT id FROM pc WHERE kode = 'PC-01'")
        .fetch_one(&state.pool)
        .await
        .unwrap()
}

pub fn png_kecil() -> Vec<u8> {
    use image::{ImageBuffer, Rgba};
    let img: ImageBuffer<Rgba<u8>, Vec<u8>> =
        ImageBuffer::from_pixel(4, 4, Rgba([10u8, 20, 30, 255]));
    let mut out = Vec::new();
    img.write_to(&mut std::io::Cursor::new(&mut out), image::ImageFormat::Png)
        .unwrap();
    out
}
