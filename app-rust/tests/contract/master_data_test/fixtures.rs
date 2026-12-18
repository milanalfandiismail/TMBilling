use axum::http::{HeaderMap, StatusCode};
use serde_json::json;
use std::sync::Arc;
use tmbilling_server::state::AppState;

use super::common::send;

fn cookie_of(headers: &HeaderMap, name: &str) -> Option<String> {
    headers
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .find(|c| c.starts_with(&format!("{name}=")))
        .and_then(|c| c.split(';').next())
        .map(|c| {
            c.split_once('=')
                .map(|(_, v)| v.to_string())
                .unwrap_or_default()
        })
}

/// Cookie sesi admin + token CSRF siap pakai untuk mutasi.
pub(super) async fn admin_session(st: Arc<AppState>) -> (String, String) {
    let reply = send(st.clone(), "GET", "/kasir/login", "", None, None).await;
    let csrf = cookie_of(&reply.headers, "csrf_token").expect("csrf cookie");
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/auth/login",
        &format!("csrf_token={csrf}"),
        Some(&csrf),
        Some(json!({ "username": "admin", "password": "rahasia123" })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let sesi = cookie_of(&reply.headers, "tm_session").expect("cookie sesi");
    let csrf = cookie_of(&reply.headers, "csrf_token").unwrap_or(csrf);
    (format!("tm_session={sesi}; csrf_token={csrf}"), csrf)
}

pub(super) async fn buat_grup(st: Arc<AppState>, cookies: &str, csrf: &str, nama: &str) -> i64 {
    let reply = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/grup/",
        cookies,
        Some(csrf),
        Some(json!({ "nama": nama, "warna": "#123456" })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    // Python hanya membalas success+message; id dibaca dari daftar.
    let reply = send(st, "GET", "/api/v1/kasir/grup/", cookies, None, None).await;
    reply.json()["grup"]
        .as_array()
        .unwrap()
        .iter()
        .find(|g| g["nama"].as_str() == Some(nama))
        .and_then(|g| g["id"].as_i64())
        .unwrap()
}

pub(super) async fn buat_paket(
    st: Arc<AppState>,
    cookies: &str,
    csrf: &str,
    nama: &str,
    grup: &str,
) -> i64 {
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/paket/",
        cookies,
        Some(csrf),
        Some(json!({ "nama": nama, "durasi_menit": 60, "harga": 8000, "grup": grup })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    reply.json()["id"].as_i64().unwrap()
}

pub(super) async fn buat_pc(
    st: Arc<AppState>,
    cookies: &str,
    csrf: &str,
    kode: &str,
    ip: &str,
) -> i64 {
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/pc/",
        cookies,
        Some(csrf),
        Some(json!({ "kode": kode, "nama": kode, "ip_address": ip, "grup": "vip" })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    reply.json()["pc"]["id"].as_i64().unwrap()
}

pub(super) async fn buat_menu(
    st: Arc<AppState>,
    cookies: &str,
    csrf: &str,
    nama: &str,
    stok: i64,
) -> i64 {
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/menu",
        cookies,
        Some(csrf),
        Some(json!({ "nama": nama, "harga": 5000, "stok": stok })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    reply.json()["data"]["id"].as_i64().unwrap()
}
