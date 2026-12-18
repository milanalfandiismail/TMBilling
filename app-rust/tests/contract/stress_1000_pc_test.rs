//! Uji beban (stress test) 1.000 PC polling 1 detik terhadap backend Axum.
//! Berjalan sepenuhnya di sandbox temp_dir DB terisolasi.

#[path = "stress_1000_pc_test/load.rs"]
mod load;
#[path = "stress_1000_pc_test/support.rs"]
mod support;
#[path = "stress_1000_pc_test/warmup.rs"]
mod warmup;

use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;
use support::{TempDir, KUNCI};
use tmbilling_server::app::router;
use tmbilling_server::config::Config;
use tmbilling_server::state::AppState;

#[tokio::test]
async fn stress_test_1000_pc_polling_1s() {
    println!("\n=== MEMULAI SETUP STRESS TEST 1.000 PC POLLING ===");
    let dir = TempDir::new("1000pc");
    let cfg = Config::load(&dir.0).unwrap();
    let st = Arc::new(AppState::new(cfg).await.unwrap());

    // Setup settings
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

    let num_cores = support::num_cpus::get();
    println!("Deteksi Hardware: {} logical CPU cores", num_cores);

    // 1. Seed 1.000 PC ke DB SQLite
    println!("Mempersiapkan data 1.000 PC di database sandbox...");
    let mut conn = st.pool.acquire().await.unwrap();
    sqlx::query("BEGIN TRANSACTION")
        .execute(&mut *conn)
        .await
        .unwrap();

    // Buat grup reguler dulu jika belum ada
    let grup_opt: Option<i64> = sqlx::query_scalar("SELECT id FROM grup LIMIT 1")
        .fetch_optional(&mut *conn)
        .await
        .unwrap();

    let grup_id = match grup_opt {
        Some(id) => id,
        None => {
            sqlx::query("INSERT INTO grup (nama, aktif) VALUES ('Reguler', 1)")
                .execute(&mut *conn)
                .await
                .unwrap();
            sqlx::query_scalar("SELECT last_insert_rowid()")
                .fetch_one(&mut *conn)
                .await
                .unwrap()
        }
    };

    for i in 1..=1000 {
        let kode = format!("PC-{:04}", i);
        let b3 = (i / 254) % 254;
        let b4 = (i % 254) + 1;
        let ip = format!("192.168.{}.{}", b3, b4);
        let mac = format!("00:1A:2B:3C:{:02X}:{:02X}", b3, b4);
        sqlx::query(
            "INSERT INTO pc (kode, ip_address, mac_address, grup_id, aktif, is_admin_mode) VALUES (?, ?, ?, ?, 1, 0)",
        )
        .bind(kode)
        .bind(ip)
        .bind(mac)
        .bind(grup_id)
        .execute(&mut *conn)
        .await
        .unwrap();
    }
    sqlx::query("COMMIT").execute(&mut *conn).await.unwrap();
    println!("1.000 PC berhasil di-seed.");

    // Buat 200 sesi aktif untuk menguji beban join & kalkulasi durasi
    sqlx::query("BEGIN TRANSACTION")
        .execute(&mut *conn)
        .await
        .unwrap();
    for i in 1..=200 {
        let mulai = chrono::Utc::now().format("%Y-%m-%d %H:%M:%S").to_string();
        let token = format!("tok-stress-{}", i);
        sqlx::query(
            "INSERT INTO sesi (pc_id, tipe, nama_guest, durasi_beli_menit, total_bayar, status, mulai_pada, token_sesi, is_afk)
             VALUES (?, 'guest', 'Guest Uji', 120, 10000, 'aktif', ?, ?, 0)",
        )
        .bind(i as i64)
        .bind(mulai)
        .bind(token)
        .execute(&mut *conn)
        .await
        .unwrap();
    }
    sqlx::query("COMMIT").execute(&mut *conn).await.unwrap();
    println!("200 Sesi aktif dibuat (800 PC idle, 200 PC in-session).");

    // 2. Bind server lokal Axum pada port random loopback
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    println!("Server uji Axum aktif di http://{}", addr);

    let server_app = router(st.clone()).into_make_service_with_connect_info::<SocketAddr>();
    tokio::spawn(async move {
        axum::serve(listener, server_app).await.unwrap();
    });

    let client = reqwest::Client::builder()
        .pool_max_idle_per_host(1000)
        .timeout(Duration::from_secs(5))
        .build()
        .unwrap();

    let target_url = format!("http://{}/api/v1/public/client/status", addr);

    warmup::warmup(&client, &target_url).await;

    load::run_stress(client, target_url, num_cores).await;
}
