//! Kontrak purge DB: validasi retensi + tidak hang saat dua purge bersamaan.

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
        path.push(format!("tm_edge_{tag}_{}_{}", std::process::id(),
            std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        std::fs::create_dir_all(&path).unwrap();
        Self(path)
    }
}
impl Drop for TempDir {
    fn drop(&mut self) { let _ = std::fs::remove_dir_all(&self.0); }
}

async fn state(tag: &str) -> (TempDir, Arc<AppState>) {
    let dir = TempDir::new(tag);
    let cfg = Config::load(&dir.0).unwrap();
    let st = Arc::new(AppState::new(cfg).await.unwrap());
    tmbilling_server::services::settings::settings_service::set(&st, "ip_whitelist_enabled", "false").await.unwrap();
    sqlx::query("UPDATE user SET password_hash = ? WHERE username = 'admin'")
        .bind(hash_password("rahasia123")).execute(&st.pool).await.unwrap();
    (dir, st)
}

struct Reply { status: StatusCode, headers: HeaderMap, body: String }
impl Reply { fn json(&self) -> Value { serde_json::from_str(&self.body).unwrap_or(Value::Null) } }

fn cookie_of(headers: &HeaderMap, name: &str) -> Option<String> {
    headers.get_all("set-cookie").iter().filter_map(|v| v.to_str().ok())
        .find(|c| c.starts_with(&format!("{name}=")))
        .and_then(|c| c.split(';').next())
        .map(|c| c.split_once('=').map(|(_, v)| v.to_string()).unwrap_or_default())
}

async fn send(st: Arc<AppState>, method: &str, uri: &str, cookies: &str, csrf: Option<&str>, body: Option<Value>) -> Reply {
    let mut builder = Request::builder().method(method).uri(uri);
    if !cookies.is_empty() { builder = builder.header("cookie", cookies); }
    if let Some(token) = csrf { builder = builder.header("x-csrftoken", token); }
    let payload = match body {
        Some(v) => { builder = builder.header("content-type", "application/json"); serde_json::to_vec(&v).unwrap() }
        None => Vec::new(),
    };
    let mut req = builder.body(Body::from(payload)).unwrap();
    req.extensions_mut().insert(ConnectInfo(LAN));
    let res = router(st).oneshot(req).await.unwrap();
    let status = res.status();
    let headers = res.headers().clone();
    let body = res.into_body().collect().await.unwrap().to_bytes();
    Reply { status, headers, body: String::from_utf8_lossy(&body).to_string() }
}

async fn admin_session(st: Arc<AppState>) -> (String, String) {
    let reply = send(st.clone(), "GET", "/kasir/login", "", None, None).await;
    let csrf = cookie_of(&reply.headers, "csrf_token").expect("csrf cookie");
    let reply = send(st, "POST", "/api/v1/kasir/auth/login", &format!("csrf_token={csrf}"), Some(&csrf),
        Some(json!({ "username": "admin", "password": "rahasia123" }))).await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let sesi = cookie_of(&reply.headers, "tm_session").expect("cookie sesi");
    let csrf = cookie_of(&reply.headers, "csrf_token").unwrap_or(csrf);
    (format!("tm_session={sesi}; csrf_token={csrf}"), csrf)
}

async fn siapkan(st: Arc<AppState>, cookies: &str, csrf: &str) -> (i64, i64) {
    let grup = send(st.clone(), "POST", "/api/v1/kasir/grup/", cookies, Some(csrf), Some(json!({ "nama": "vip", "warna": "#123456" }))).await;
    assert_eq!(grup.status, StatusCode::CREATED, "{}", grup.body);
    let paket = send(st.clone(), "POST", "/api/v1/kasir/paket/", cookies, Some(csrf),
        Some(json!({ "nama": "Paket 1 Jam", "durasi_menit": 60, "harga": 8000, "grup": "vip" }))).await;
    assert_eq!(paket.status, StatusCode::CREATED, "{}", paket.body);
    let pc = send(st, "POST", "/api/v1/kasir/pc/", cookies, Some(csrf),
        Some(json!({ "kode": "PC-01", "nama": "PC-01", "ip_address": "192.168.1.10", "grup": "vip" }))).await;
    assert_eq!(pc.status, StatusCode::CREATED, "{}", pc.body);
    (paket.json()["id"].as_i64().unwrap(), pc.json()["pc"]["id"].as_i64().unwrap())
}

async fn buka_guest(st: Arc<AppState>, cookies: &str, csrf: &str, paket_id: i64) -> (i64, Value) {
    let reply = send(st, "POST", "/api/v1/kasir/sesi/buka-guest", cookies, Some(csrf),
        Some(json!({ "pc_kode": "PC-01", "paket_id": paket_id, "nama_guest": "Budi", "metode_pembayaran": "Tunai" }))).await;
    assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    let v = reply.json();
    (v["sesi_id"].as_i64().unwrap(), v)
}

async fn hitung(st: &AppState, sql: &str, id: i64) -> i64 {
    sqlx::query_scalar::<_, i64>(sql).bind(id).fetch_one(&st.pool).await.unwrap()
}

async fn purge(st: Arc<AppState>, cookies: &str, csrf: &str, bulan: i64) -> Reply {
    send(st, "POST", "/api/v1/kasir/settings/database/purge-and-vacuum", cookies, Some(csrf),
        Some(json!({ "retention_months": bulan }))).await
}

#[tokio::test]
async fn retensi_nol_ditolak() {
    let (_d, st) = state("purge_zero").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let r = purge(st, &cookies, &csrf, 0).await;
    assert_eq!(r.status, StatusCode::BAD_REQUEST, "{}", r.body);
}

#[tokio::test]
async fn retensi_di_atas_batas_ditolak() {
    let (_d, st) = state("purge_big").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let r = purge(st, &cookies, &csrf, 999).await;
    assert_eq!(r.status, StatusCode::BAD_REQUEST, "{}", r.body);
}

#[tokio::test]
async fn purge_bersamaan_tidak_hang() {
    let (_d, st) = state("purge_race").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let a = { let (s, c, t) = (st.clone(), cookies.clone(), csrf.clone()); tokio::spawn(async move { purge(s, &c, &t, 12).await.status }) };
    let b = { let (s, c, t) = (st.clone(), cookies.clone(), csrf.clone()); tokio::spawn(async move { purge(s, &c, &t, 12).await.status }) };
    let hasil = tokio::time::timeout(std::time::Duration::from_secs(60), async { (a.await.unwrap(), b.await.unwrap()) }).await.expect("purge menggantung lebih dari 60s");
    let ok = [hasil.0, hasil.1];
    assert!(ok.iter().all(|s| *s == StatusCode::OK || *s == StatusCode::CONFLICT), "{:?}", ok);
}
