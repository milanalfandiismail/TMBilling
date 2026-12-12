//! Test jalur uang terpadu: buka guest → tambah waktu batch → tutup.
//!
//! Memastikan setiap langkah mencatat tepat satu transaksi dengan nilai yang
//! benar, dan total pendapatan satu sesi konsisten.

use axum::body::Body;
use axum::extract::ConnectInfo;
use axum::http::{HeaderMap, Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;
use tmbilling_server::app::router;
use tmbilling_server::config::Config;
use tmbilling_server::models::user::hash_password;
use tmbilling_server::state::AppState;
use tower::ServiceExt;

const LAN: SocketAddr = SocketAddr::new(
    std::net::IpAddr::V4(std::net::Ipv4Addr::new(192, 168, 1, 50)),
    5000,
);

struct TempDir(PathBuf);

impl TempDir {
    fn new(tag: &str) -> Self {
        let mut path = std::env::temp_dir();
        path.push(format!(
            "tm_money_{tag}_{}_{}",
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

async fn state(tag: &str) -> (TempDir, Arc<AppState>) {
    let dir = TempDir::new(tag);
    let cfg = Config::load(&dir.0).unwrap();
    let st = Arc::new(AppState::new(cfg).await.unwrap());
    tmbilling_server::services::settings::settings_service::set(&st, "ip_whitelist_enabled", "false")
        .await
        .unwrap();
    sqlx::query("UPDATE user SET password_hash = ? WHERE username = 'admin'")
        .bind(hash_password("rahasia123"))
        .execute(&st.pool)
        .await
        .unwrap();
    (dir, st)
}

struct Reply {
    status: StatusCode,
    headers: HeaderMap,
    body: String,
}

impl Reply {
    fn json(&self) -> Value {
        serde_json::from_str(&self.body).unwrap_or(Value::Null)
    }
}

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

async fn send(
    st: Arc<AppState>,
    method: &str,
    uri: &str,
    cookies: &str,
    csrf: Option<&str>,
    body: Option<Value>,
) -> Reply {
    let mut builder = Request::builder().method(method).uri(uri);
    if !cookies.is_empty() {
        builder = builder.header("cookie", cookies);
    }
    if let Some(token) = csrf {
        builder = builder.header("x-csrftoken", token);
    }
    let payload = match body {
        Some(v) => {
            builder = builder.header("content-type", "application/json");
            serde_json::to_vec(&v).unwrap()
        }
        None => Vec::new(),
    };
    let mut req = builder.body(Body::from(payload)).unwrap();
    req.extensions_mut().insert(ConnectInfo(LAN));
    let res = router(st).oneshot(req).await.unwrap();
    let status = res.status();
    let headers = res.headers().clone();
    let body = res.into_body().collect().await.unwrap().to_bytes();
    Reply {
        status,
        headers,
        body: String::from_utf8_lossy(&body).to_string(),
    }
}

async fn admin_session(st: Arc<AppState>) -> (String, String) {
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

async fn siapkan(st: Arc<AppState>, cookies: &str, csrf: &str) -> (i64, i64) {
    for (uri, body) in [
        (
            "/api/v1/kasir/grup/",
            json!({ "nama": "vip", "warna": "#123456" }),
        ),
    ] {
        let reply = send(st.clone(), "POST", uri, cookies, Some(csrf), Some(body)).await;
        assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    }
    let paket = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/paket/",
        cookies,
        Some(csrf),
        Some(json!({
            "nama": "Paket 1 Jam", "durasi_menit": 60, "harga": 8000, "grup": "vip"
        })),
    )
    .await;
    assert_eq!(paket.status, StatusCode::CREATED, "{}", paket.body);
    let pc = send(
        st,
        "POST",
        "/api/v1/kasir/pc/",
        cookies,
        Some(csrf),
        Some(json!({
            "kode": "PC-01", "nama": "PC-01", "ip_address": "192.168.1.10", "grup": "vip"
        })),
    )
    .await;
    assert_eq!(pc.status, StatusCode::CREATED, "{}", pc.body);
    (
        paket.json()["id"].as_i64().unwrap(),
        pc.json()["pc"]["id"].as_i64().unwrap(),
    )
}

#[tokio::test]
async fn alur_uang_guest_tercatat_konsisten() {
    let (_dir, st) = state("alur").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _pc) = siapkan(st.clone(), &cookies, &csrf).await;

    // 1. Buka sesi guest: satu transaksi Rp 8.000.
    let buka = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/buka-guest",
        &cookies,
        Some(&csrf),
        Some(json!({
            "pc_kode": "PC-01", "paket_id": paket_id, "nama_guest": "Budi",
            "metode_pembayaran": "Tunai"
        })),
    )
    .await;
    assert_eq!(buka.status, StatusCode::CREATED, "{}", buka.body);
    let sesi_id = buka.json()["sesi_id"].as_i64().unwrap();

    // 2. Tambah waktu batch 2 paket: transaksi Rp 16.000.
    let tambah = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/sesi/tambah-waktu-batch",
        &cookies,
        Some(&csrf),
        Some(json!({
            "sesi_ids": [sesi_id],
            "selections": [{"paket_id": paket_id, "qty": 2}],
            "metode_pembayaran": "Tunai",
            "client_request_id": "money-flow-1"
        })),
    )
    .await;
    assert_eq!(tambah.status, StatusCode::OK, "{}", tambah.body);

    // 3. Tutup sesi: status selesai, tidak menambah pendapatan.
    let tutup = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/sesi/tutup/{sesi_id}"),
        &cookies,
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(tutup.status, StatusCode::OK, "{}", tutup.body);

    let status: String = sqlx::query_scalar("SELECT status FROM sesi WHERE id = ?")
        .bind(sesi_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(status, "selesai");

    let total: i64 = sqlx::query_scalar("SELECT COALESCE(SUM(jumlah), 0) FROM transaksi WHERE sesi_id = ?")
        .bind(sesi_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(total, 24_000, "total pendapatan sesi harus 8.000 + 16.000");

    let baris: Vec<(String, i64)> =
        sqlx::query_as("SELECT jenis, jumlah FROM transaksi WHERE sesi_id = ? ORDER BY id")
            .bind(sesi_id)
            .fetch_all(&st.pool)
            .await
            .unwrap();
    assert!(baris.iter().any(|(j, n)| j == "beli_paket_guest" && *n == 8_000), "{baris:?}");
    assert!(baris.iter().any(|(j, n)| j == "tambah_waktu_guest" && *n == 16_000), "{baris:?}");
}
