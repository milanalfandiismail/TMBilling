//! Kontrak hitungan sisa menit: dashboard, model, dan SQL harus satu sumber.
//!
//! `menit_pause_total` tidak lagi memengaruhi hitungan (kolom DB tetap ada
//! demi kompatibilitas, nilainya selalu 0 sejak Python).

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
use tmbilling_server::repositories::sql_fragments::MENIT_TERPAKAI_SQL;
use tmbilling_server::state::AppState;
use tmbilling_server::utils::time::now_db;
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

async fn sisa_dashboard(st: Arc<AppState>, cookies: &str) -> i64 {
    let reply = send(st.clone(), "GET", "/api/v1/kasir/dashboard/pc", cookies, None, None).await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let v: Value = serde_json::from_str(&reply.body).unwrap();
    v["pc_list"][0]["sesi_detail"]["sisa_menit"].as_i64().unwrap()
}

#[tokio::test]
async fn dashboard_sisa_guest_memotong_menit_berjalan() {
    let (_d, st) = state("sisa_guest").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _) = siapkan(st.clone(), &cookies, &csrf).await;
    let (_sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;
    let sisa = sisa_dashboard(st.clone(), &cookies).await;
    assert!((59..=60).contains(&sisa), "sisa={sisa}, harusnya 60 (baru dibuka)");
}

#[tokio::test]
async fn kolom_pause_tidak_lagi_memengaruhi_sisa() {
    let (_d, st) = state("pause_abaikan").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;
    sqlx::query("UPDATE sesi SET menit_pause_total = ? WHERE id = ?")
        .bind(60i64).bind(sesi_id).execute(&st.pool).await.unwrap();
    let sisa = sisa_dashboard(st.clone(), &cookies).await;
    assert!((59..=60).contains(&sisa), "sisa={sisa}; pause harus diabaikan, bukan mengurangi 60 menit");
}

#[tokio::test]
async fn parity_dashboard_model_dan_sql() {
    let (_d, st) = state("parity").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;

    let sisa = sisa_dashboard(st.clone(), &cookies).await;
    let model = tmbilling_server::repositories::sesi::get_aktif_by_id(&st.pool, sesi_id)
        .await.unwrap().expect("sesi aktif");
    let now = now_db();
    assert!((model.sisa_menit(now) - sisa).abs() <= 1,
        "model={} vs dashboard={}", model.sisa_menit(now), sisa);

    let sql = format!("SELECT {} FROM sesi s WHERE s.id = ?", MENIT_TERPAKAI_SQL);
    let sql_terpakai: i64 = sqlx::query_scalar(&sql).bind(sesi_id)
        .fetch_one(&st.pool).await.unwrap();
    let model_terpakai = model.menit_terpakai(now);
    assert!((sql_terpakai - model_terpakai).abs() <= 1,
        "SQL terpakai={sql_terpakai} vs model={model_terpakai}");
}

#[tokio::test]
async fn tutup_mencatat_transaksi() {
    let (_d, st) = state("tutup").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let (paket_id, _) = siapkan(st.clone(), &cookies, &csrf).await;
    let (sesi_id, _) = buka_guest(st.clone(), &cookies, &csrf, paket_id).await;
    let tutup = send(st.clone(), "POST", &format!("/api/v1/kasir/sesi/tutup/{sesi_id}"), &cookies, Some(&csrf), None).await;
    assert_eq!(tutup.status, StatusCode::OK, "{}", tutup.body);
    let status = sqlx::query_scalar::<_, String>("SELECT status FROM sesi WHERE id = ?")
        .bind(sesi_id).fetch_one(&st.pool).await.unwrap();
    assert_eq!(status, "selesai");
    let n: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM transaksi WHERE sesi_id = ?")
        .bind(sesi_id).fetch_one(&st.pool).await.unwrap();
    assert!(n >= 1, "transaksi sesi harus tercatat");
}
