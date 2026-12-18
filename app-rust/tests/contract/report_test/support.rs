//! Helper bersama kontrak laporan: billing, struk, hapus nota, audit log, PDF.

use axum::body::Body;
use axum::extract::ConnectInfo;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;
use tmbilling_server::app::router;
use tmbilling_server::config::Config;
use tmbilling_server::state::AppState;
use tower::ServiceExt;

const LOCAL: SocketAddr = SocketAddr::new(
    std::net::IpAddr::V4(std::net::Ipv4Addr::new(127, 0, 0, 1)),
    5000,
);
const KUNCI: &str = "kunci-uji-report";

pub(super) struct TempDir(PathBuf);

impl TempDir {
    fn new(tag: &str) -> Self {
        let mut path = std::env::temp_dir();
        path.push(format!(
            "tm_report_{tag}_{}_{}",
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

pub(super) async fn state(tag: &str) -> (TempDir, Arc<AppState>) {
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

pub(super) struct Reply {
    pub(super) status: StatusCode,
    pub(super) body: String,
    headers: axum::http::HeaderMap,
}

impl Reply {
    pub(super) fn json(&self) -> Value {
        serde_json::from_str(&self.body).unwrap_or(Value::Null)
    }
}

pub(super) async fn kirim(
    st: Arc<AppState>,
    method: &str,
    uri: &str,
    data: Option<Value>,
    cookies: &[String],
    csrf: Option<&str>,
) -> Reply {
    let payload = match data {
        Some(v) => serde_json::to_vec(&v).unwrap(),
        None => Vec::new(),
    };
    let mut builder = Request::builder()
        .method(method)
        .uri(uri)
        .header("content-type", "application/json");
    if !cookies.is_empty() {
        builder = builder.header("cookie", cookies.join("; "));
    }
    // CSRF double-submit: header diambil dari cookie sesi bila ada.
    let _ = csrf;
    if let Some(c) = cookies
        .iter()
        .find(|c| c.starts_with("csrf_token="))
        .map(|c| c.trim_start_matches("csrf_token=").to_string())
    {
        builder = builder.header("X-CSRFToken", c);
    }
    let mut req = builder.body(Body::from(payload)).unwrap();
    req.extensions_mut().insert(ConnectInfo(LOCAL));
    let res = router(st).oneshot(req).await.unwrap();
    let status = res.status();
    let headers = res.headers().clone();
    let body = res.into_body().collect().await.unwrap().to_bytes();
    Reply {
        status,
        body: String::from_utf8_lossy(&body).to_string(),
        headers,
    }
}

fn cookies_of(reply: &Reply) -> Vec<String> {
    reply
        .headers
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .map(|v| v.split(';').next().unwrap_or("").to_string())
        .collect()
}

pub(super) async fn admin(state: &Arc<AppState>) -> (Vec<String>, i64) {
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
    let mut semua = cookies;
    semua.push(format!("csrf_token={csrf}"));
    (semua, uid)
}

/// Satu transaksi billing + satu transaksi kantin pada tanggal lokal hari ini.
pub(super) async fn seed_transaksi(st: &Arc<AppState>) -> i64 {
    let hari = tmbilling_server::utils::time::today_local(&st.cfg.timezone)
        .format("%Y-%m-%d")
        .to_string();
    let stamp = format!("{hari} 10:00:00");
    let id: i64 = sqlx::query_scalar(
        "INSERT INTO transaksi (jenis, jumlah, menit, keterangan, dibuat_pada, no_nota, metode_pembayaran, operator)
         VALUES ('beli_paket_guest', 10000, 60, 'Guest uji', ?, 'TM-uji-001', 'Tunai', 'admin') RETURNING id",
    )
    .bind(&stamp)
    .fetch_one(&st.pool)
    .await
    .unwrap();
    let menu_id: i64 = sqlx::query_scalar(
        "INSERT INTO menu_item (nama, harga, stok, is_active) VALUES ('Kopi uji', 2500, 10, 1) RETURNING id",
    )
    .fetch_one(&st.pool)
    .await
    .unwrap();
    sqlx::query(
        "INSERT INTO transaksi_menu (no_nota, menu_id, jumlah, total_harga, pc_kode, tanggal, kasir_id, tunai, kembalian, metode_pembayaran, operator)
         VALUES ('TMM-uji-001', ?, 2, 5000, 'PC-01', ?, NULL, 5000, 0, 'Tunai', 'admin')",
    )
    .bind(menu_id)
    .bind(&stamp)
    .execute(&st.pool)
    .await
    .unwrap();
    id
}
