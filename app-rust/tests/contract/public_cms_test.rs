//! Kontrak halaman publik: maintenance/arsip, turnamen, dashboard & TV publik, timezone, landing/gmaps/specs.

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
            "tm_t8_{tag}_{}_{}",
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
    tmbilling_server::services::settings::settings_service::set(
        &st,
        "ip_whitelist_enabled",
        "false",
    )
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

/// Cookie sesi admin + token CSRF siap pakai untuk mutasi.
async fn csrf_token(st: Arc<AppState>) -> String {
    let reply = send(st, "GET", "/kasir/login", "", None, None).await;
    cookie_of(&reply.headers, "csrf_token").unwrap_or_default()
}

async fn login(st: Arc<AppState>, username: &str, password: &str) -> Reply {
    let token = csrf_token(st.clone()).await;
    send(
        st,
        "POST",
        "/api/v1/kasir/auth/login",
        &format!("csrf_token={token}"),
        Some(&token),
        Some(json!({"username": username, "password": password})),
    )
    .await
}

/// Bikin kasir kedua, login, kembalikan (cookie, csrf).
fn cookie_dari(reply: &Reply) -> (String, String) {
    let session = cookie_of(&reply.headers, "tm_session").expect("cookie sesi");
    let csrf = cookie_of(&reply.headers, "csrf_token").expect("csrf");
    (format!("tm_session={session}; csrf_token={csrf}"), csrf)
}

async fn admin(st: Arc<AppState>) -> (String, String) {
    let reply = login(st, "admin", "rahasia123").await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    cookie_dari(&reply)
}

#[tokio::test]
async fn maintenance_dan_arsip() {
    let (_dir, st) = state("maint").await;
    let (cookie, csrf) = admin(st.clone()).await;
    sqlx::query("INSERT INTO grup (nama, warna, keterangan, aktif, dibuat_pada) VALUES ('reguler', '#888888', '', 1, '2026-01-01 00:00:00')")
        .execute(&st.pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif, is_admin_mode, pos_x, pos_y) VALUES ('PC-01','PC 01','192.168.1.10','AA:BB:CC:DD:EE:01',1,1,0,-1,-1)")
        .execute(&st.pool)
        .await
        .unwrap();

    let tiket = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/maintenance/create",
        &cookie,
        Some(&csrf),
        Some(json!({"pc_id": 1, "kategori": "HARDWARE", "prioritas": "TINGGI", "judul": "Mouse rusak"})),
    )
    .await;
    assert_eq!(tiket.status, StatusCode::CREATED, "{}", tiket.body);

    let daftar = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/maintenance/list",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(daftar.status, StatusCode::OK, "{}", daftar.body);
    assert_eq!(daftar.json()["tickets"].as_array().unwrap().len(), 1);

    let status = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/maintenance/1/status",
        &cookie,
        Some(&csrf),
        Some(json!({"status": "SELESAI", "biaya": 25000})),
    )
    .await;
    assert_eq!(status.status, StatusCode::OK, "{}", status.body);

    let arsip = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/arsip/",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(arsip.status, StatusCode::OK, "{}", arsip.body);
    assert!(arsip.json()["data"]["pc"].is_array());
}

#[tokio::test]
async fn tournament_bracket_dan_skor() {
    let (_dir, st) = state("turn").await;
    let (cookie, csrf) = admin(st.clone()).await;

    let buat = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/tournament",
        &cookie,
        Some(&csrf),
        Some(
            json!({"nama": "Turnamen Uji", "tipe_jalur": "playoff", "bo_format": 3,
                    "teams": ["Alpha", "Bravo"]}),
        ),
    )
    .await;
    assert_eq!(buat.status, StatusCode::CREATED, "{}", buat.body);

    let satu_tim = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/tournament",
        &cookie,
        Some(&csrf),
        Some(json!({"nama": "Kurang Tim", "tipe_jalur": "playoff", "teams": ["Sendiri"]})),
    )
    .await;
    assert_eq!(satu_tim.status, StatusCode::BAD_REQUEST);

    let daftar = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/tournament/",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(daftar.status, StatusCode::OK, "{}", daftar.body);
    assert_eq!(daftar.json()["tournaments"].as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn dashboard_dan_tv_publik() {
    let (_dir, st) = state("dash").await;
    let (cookie, _csrf) = admin(st.clone()).await;
    sqlx::query("INSERT INTO grup (nama, warna, keterangan, aktif, dibuat_pada) VALUES ('reguler', '#888888', '', 1, '2026-01-01 00:00:00')")
        .execute(&st.pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif, is_admin_mode, pos_x, pos_y) VALUES ('PC-01','PC 01','192.168.1.10','AA:BB:CC:DD:EE:01',1,1,0,-1,-1)")
        .execute(&st.pool)
        .await
        .unwrap();

    let kartu = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/dashboard/pc",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(kartu.status, StatusCode::OK, "{}", kartu.body);
    assert_eq!(kartu.json()["pc_list"].as_array().unwrap().len(), 1);
    assert!(kartu.json()["by_grup"]["reguler"].is_array());

    let tv = send(st.clone(), "GET", "/api/v1/public/tv/data", "", None, None).await;
    assert_eq!(tv.status, StatusCode::OK, "{}", tv.body);
    assert_eq!(tv.json()["data"]["occupancy"]["total_pc"], 1);
}

#[tokio::test]
async fn halaman_publik_render_200_tanpa_emoji() {
    let (_dir, st) = state("pub_pages").await;
    for path in [
        "/",
        "/livepc",
        "/paket",
        "/spesifikasi",
        "/games",
        "/tv",
        "/tv/static",
        "/member/login",
    ] {
        let res = send(st.clone(), "GET", path, "", None, None).await;
        assert_eq!(res.status, StatusCode::OK, "path={path}");
        assert!(
            !res.body.contains("Render gagal"),
            "template gagal dirender pada {path}: {}",
            res.body
        );
        assert!(
            res.body.contains("<!DOCTYPE html") || res.body.contains("<html"),
            "respons bukan HTML valid pada {path}"
        );
        for emoji in ["💡", "🎮", "💻", "📢"] {
            assert!(
                !res.body.contains(emoji),
                "masih ada emoji {emoji} di {path}"
            );
        }
    }
}

#[tokio::test]
async fn perubahan_timezone_tercermin_di_tv_dan_halaman_publik() {
    let (_dir, st) = state("pub_tz").await;
    let (cookie, csrf) = admin(st.clone()).await;

    let set_tz = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/settings/timezone",
        &cookie,
        Some(&csrf),
        Some(json!({"value": "Asia/Jakarta"})),
    )
    .await;
    assert_eq!(set_tz.status, StatusCode::OK, "{}", set_tz.body);

    let tv = send(st.clone(), "GET", "/api/v1/public/tv/data", "", None, None).await;
    assert_eq!(tv.status, StatusCode::OK, "{}", tv.body);
    assert_eq!(tv.json()["data"]["settings"]["timezone_abbr"], "WIB");
}

#[tokio::test]
async fn landing_gmaps_specs_dan_pc_status() {
    let (_dir, st) = state("cms_adv").await;
    let (cookie, csrf) = admin(st.clone()).await;

    // 1. Landing page gmaps_info parser verification
    let iframe_gmaps = r#"<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d-1.23!2d116.85!3d-1.26" width="600"></iframe>"#;
    let set_gmaps = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/settings/warnet_gmaps",
        &cookie,
        Some(&csrf),
        Some(json!({
            "value": iframe_gmaps,
        })),
    )
    .await;
    assert_eq!(set_gmaps.status, StatusCode::OK, "{}", set_gmaps.body);

    let landing = send(st.clone(), "GET", "/", "", None, None).await;
    assert_eq!(landing.status, StatusCode::OK);
    assert!(
        landing.body.contains("https:&#x2f;&#x2f;www.google.com&#x2f;maps&#x2f;embed?pb=!1m18!1m12!1m3!1d-1.23!2d116.85!3d-1.26")
            || landing.body.contains("https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d-1.23!2d116.85!3d-1.26"),
        "iframe embed url tidak muncul di landing: {}",
        landing.body
    );

    // 2. Specs sorting & baseline cores/sticks extraction
    sqlx::query("INSERT INTO grup (nama, warna, keterangan, aktif, dibuat_pada) VALUES ('VIP', '#e11d48', '', 1, '2026-01-01 00:00:00')")
        .execute(&st.pool)
        .await
        .unwrap();

    let _pc10_id = sqlx::query("INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif, is_admin_mode, pos_x, pos_y) VALUES ('PC-10','PC 10','192.168.1.10','AA:BB:CC:DD:EE:10',1,1,0,-1,-1)")
        .execute(&st.pool)
        .await
        .unwrap()
        .last_insert_rowid();

    let pc2_id = sqlx::query("INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif, is_admin_mode, pos_x, pos_y) VALUES ('PC-2','PC 02','192.168.1.2','AA:BB:CC:DD:EE:02',1,1,0,-1,-1)")
        .execute(&st.pool)
        .await
        .unwrap()
        .last_insert_rowid();

    let baseline_json = json!({
        "cpu": {"name": "AMD Ryzen 5 5600X", "cores": 6},
        "ram_sticks": ["8 GB DDR4 3200", "8 GB DDR4 3200"]
    }).to_string();

    sqlx::query("INSERT INTO hardware_monitor (pc_id, cpu_name, gpu_name, total_ram, hardware_baseline) VALUES (?, 'AMD Ryzen 5 5600X', 'RTX 3060', '16 GB', ?)")
        .bind(pc2_id)
        .bind(&baseline_json)
        .execute(&st.pool)
        .await
        .unwrap();

    let specs = send(st.clone(), "GET", "/spesifikasi", "", None, None).await;
    assert_eq!(specs.status, StatusCode::OK);
    // Verifikasi natural sort: PC-2 sebelum PC-10 di HTML
    let pos_pc2 = specs.body.find("PC-2").unwrap_or(usize::MAX);
    let pos_pc10 = specs.body.find("PC-10").unwrap_or(usize::MAX);
    assert!(pos_pc2 < pos_pc10, "PC-2 harus sebelum PC-10 (natural sort)");
    assert!(specs.body.contains(r#""cores":6"#), "cores harus terisi di specs catalog json");
    assert!(specs.body.contains("8 GB DDR4 3200"), "ram sticks harus ada di catalog json");

    // 3. /pc-status natural sort & remaining time calculation
    // Sesi aktif untuk PC-2 (guest, 60 menit beli, pause 10 menit, mulai sekarang)
    let now = tmbilling_server::utils::time::now_db();
    let mulai = (now - chrono::Duration::minutes(20)).format("%Y-%m-%d %H:%M:%S").to_string();
    sqlx::query(
        "INSERT INTO sesi (pc_id, tipe, status, mulai_pada, durasi_beli_menit, menit_pause_total, nama_guest, total_bayar, is_admin, is_afk)
         VALUES (?, 'guest', 'aktif', ?, 60, 10, 'Budi', 10000, 0, 0)"
    )
    .bind(pc2_id)
    .bind(&mulai)
    .execute(&st.pool)
    .await
    .unwrap();

    let status_res = send(st.clone(), "GET", "/pc-status", "", None, None).await;
    assert_eq!(status_res.status, StatusCode::OK);
    let pcs = status_res.json();
    let arr = pcs.as_array().expect("array expected");
    assert_eq!(arr.len(), 2);
    // Natural sort: arr[0] = PC-2, arr[1] = PC-10
    assert_eq!(arr[0]["kode"], "PC-2");
    assert_eq!(arr[1]["kode"], "PC-10");
    assert_eq!(arr[0]["nama"], "Budi");
    // Sisa: 60 - (20 - 10) = 50m
    assert_eq!(arr[0]["sisa_waktu_display"], "50m");
    assert_eq!(arr[0]["status"], "terpakai");
    assert_eq!(arr[1]["status"], "kosong");
}

#[tokio::test]
async fn member_portal_profil_update_dan_sanitasi() {
    let (_dir, st) = state("mem_portal").await;

    // Seed grup & member
    let grup_id: i64 = sqlx::query_scalar(
        "INSERT INTO grup (nama, warna, keterangan, aktif) VALUES ('reguler', '#888888', '', 1) RETURNING id",
    )
    .fetch_one(&st.pool)
    .await
    .unwrap();

    let pass = tmbilling_server::models::user::hash_password("member123");
    let member_id: i64 = sqlx::query_scalar(
        "INSERT INTO member (username, password_hash, nama_lengkap, email, no_hp, grup_id, aktif, dibuat_pada, waktu_tersimpan) \
         VALUES ('member01', ?, 'Member Asli', 'asli@tm.id', '08123456789', ?, 1, '2026-01-01 00:00:00', 120) RETURNING id",
    )
    .bind(&pass)
    .bind(grup_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();

    // Login via portal publik (memerlukan CSRF double-submit)
    let csrf_tok = "test_csrf_token_secret_123456";
    let csrf_cookie = format!("csrf_token={csrf_tok}");
    let login_res = send(
        st.clone(),
        "POST",
        "/member/login",
        &csrf_cookie,
        Some(csrf_tok),
        Some(json!({"username": "member01", "password": "member123"})),
    )
    .await;
    assert_eq!(login_res.status, StatusCode::OK, "{}", login_res.body);
    let cookie_val = cookie_of(&login_res.headers, "tm_member").unwrap_or_default();
    assert!(!cookie_val.is_empty(), "tm_member cookie must exist");

    let member_cookies = format!("tm_member={cookie_val}; csrf_token={csrf_tok}");

    // Update profil via cookie
    let update_res = send(
        st.clone(),
        "POST",
        "/member/profile/update",
        &member_cookies,
        Some(csrf_tok),
        Some(json!({
            "nama_lengkap": "Member Diperbarui",
            "email": "baru@tm.id",
            "no_hp": "08999999999"
        })),
    )
    .await;
    assert_eq!(update_res.status, StatusCode::OK, "{}", update_res.body);

    let (nama, email): (Option<String>, Option<String>) = sqlx::query_as(
        "SELECT nama_lengkap, email FROM member WHERE id = ?",
    )
    .bind(member_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();
    assert_eq!(nama.as_deref(), Some("Member Diperbarui"));
    assert_eq!(email.as_deref(), Some("baru@tm.id"));
}

#[tokio::test]
async fn member_portal_tolak_mutasi_tanpa_csrf() {
    let (_dir, st) = state("mem_csrf").await;

    let page = send(st.clone(), "GET", "/member/login", "", None, None).await;
    assert_eq!(page.status, StatusCode::OK);
    let tok = cookie_of(&page.headers, "csrf_token").expect("cookie csrf dari halaman member");
    let cookie = format!("csrf_token={tok}");

    let update = send(
        st.clone(),
        "POST",
        "/member/profile/update",
        &cookie,
        None,
        Some(json!({"nama_lengkap": "Tanpa CSRF"})),
    )
    .await;
    assert_eq!(update.status, StatusCode::BAD_REQUEST, "{}", update.body);

    let logout = send(st.clone(), "POST", "/member/logout", &cookie, None, None).await;
    assert_eq!(logout.status, StatusCode::BAD_REQUEST, "{}", logout.body);

    let login = send(
        st.clone(),
        "POST",
        "/member/login",
        &cookie,
        None,
        Some(json!({"username": "member01", "password": "member123"})),
    )
    .await;
    assert_eq!(login.status, StatusCode::BAD_REQUEST, "{}", login.body);
}
