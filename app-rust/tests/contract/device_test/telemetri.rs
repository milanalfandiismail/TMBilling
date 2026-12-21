use super::support::*;
use axum::body::Body;
use axum::extract::ConnectInfo;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use image::{DynamicImage, ImageFormat, Rgba, RgbaImage};
use serde_json::json;
use tmbilling_server::app::router;
use tower::ServiceExt;

#[tokio::test]
async fn telemetri_tanpa_api_key_ditolak() {
    let (_dir, st) = state("tel-401").await;
    let reply = monitor_post(st.clone(), "salah", json!({"CpuUsage": 10})).await;
    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
    assert!(st.mismatch.is_mismatch("127.0.0.1"));
}

#[tokio::test]
async fn telemetri_menyimpan_baris_hardware() {
    let (_dir, st) = state("tel-ok").await;
    let pc_id = seed_pc(&st).await;
    let reply = monitor_post(
        st.clone(),
        KUNCI,
        json!({"CpuUsage": 12.5, "CpuTemp": 45, "TotalRam": "16 GB", "CpuName": "Ryzen 5"}),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let (usage, nama): (f64, String) =
        sqlx::query_as("SELECT cpu_usage, cpu_name FROM hardware_monitor WHERE pc_id = ?")
            .bind(pc_id)
            .fetch_one(&st.pool)
            .await
            .unwrap();
    assert_eq!(usage, 12.5);
    assert_eq!(nama, "Ryzen 5");
    assert_eq!(reply.json()["success"], json!(true));
}

#[tokio::test]
async fn screenshot_bukan_gambar_ditolak() {
    let (_dir, st) = state("ss-bad").await;
    seed_pc(&st).await;
    let mut req = Request::builder()
        .method("POST")
        .uri("/api/v1/public/client/screenshot/upload")
        .header("x-client-key", KUNCI)
        .header("content-type", "application/octet-stream")
        .body(Body::from(vec![1u8, 2, 3, 4]))
        .unwrap();
    req.extensions_mut().insert(ConnectInfo(LOCAL));
    let res = router(st.clone()).oneshot(req).await.unwrap();
    assert_eq!(res.status(), StatusCode::BAD_REQUEST);
    let body = res.into_body().collect().await.unwrap().to_bytes();
    assert!(String::from_utf8_lossy(&body).contains("Data gambar tidak valid"));
}

fn png_lebih_dari_dua_mib() -> Vec<u8> {
    let mut img = RgbaImage::new(1200, 1000);
    let mut seed = 0x1234_5678u32;
    for p in img.pixels_mut() {
        seed ^= seed << 13;
        seed ^= seed >> 17;
        seed ^= seed << 5;
        *p = Rgba([seed as u8, (seed >> 8) as u8, (seed >> 16) as u8, 255]);
    }
    let mut out = std::io::Cursor::new(Vec::new());
    DynamicImage::ImageRgba8(img)
        .write_to(&mut out, ImageFormat::Png)
        .unwrap();
    let bytes = out.into_inner();
    assert!(bytes.len() > 2 * 1024 * 1024, "PNG uji harus >2MiB: {}", bytes.len());
    assert!(bytes.len() <= 10 * 1024 * 1024, "PNG uji harus <=10MiB: {}", bytes.len());
    bytes
}

#[tokio::test]
async fn screenshot_lebih_dari_dua_mib_diterima() {
    let (_dir, st) = state("ss-big-ok").await;
    seed_pc(&st).await;
    let mut req = Request::builder()
        .method("POST")
        .uri("/api/v1/public/client/screenshot/upload")
        .header("x-client-key", KUNCI)
        .header("content-type", "image/png")
        .body(Body::from(png_lebih_dari_dua_mib()))
        .unwrap();
    req.extensions_mut().insert(ConnectInfo(LOCAL));
    let res = router(st.clone()).oneshot(req).await.unwrap();
    assert_eq!(res.status(), StatusCode::OK);
}

#[tokio::test]
async fn screenshot_lebih_dari_batas_layanan_ditolak() {
    let (_dir, st) = state("ss-too-big").await;
    seed_pc(&st).await;
    let mut req = Request::builder()
        .method("POST")
        .uri("/api/v1/public/client/screenshot/upload")
        .header("x-client-key", KUNCI)
        .header("content-type", "image/png")
        .body(Body::from(vec![0u8; 10 * 1024 * 1024 + 1]))
        .unwrap();
    req.extensions_mut().insert(ConnectInfo(LOCAL));
    let res = router(st.clone()).oneshot(req).await.unwrap();
    assert_eq!(res.status(), StatusCode::PAYLOAD_TOO_LARGE);
}

#[tokio::test]
async fn screenshot_valid_tersimpan_dan_hanya_admin() {
    let (_dir, st) = state("ss-ok").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, kasir_id) = admin(&st).await;
    buka_shift(&st, kasir_id).await;

    let mut req = Request::builder()
        .method("POST")
        .uri("/api/v1/public/client/screenshot/upload")
        .header("x-client-key", KUNCI)
        .header("content-type", "application/octet-stream")
        .body(Body::from(png_kecil()))
        .unwrap();
    req.extensions_mut().insert(ConnectInfo(LOCAL));
    let res = router(st.clone()).oneshot(req).await.unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    let path = st
        .cfg
        .root
        .join("instance")
        .join("uploads")
        .join("screenshots")
        .join("PC-01.png");
    assert!(
        path.exists(),
        "screenshot harus tersimpan di {}",
        path.display()
    );

    let img = kirim(
        st.clone(),
        "GET",
        &format!("/api/v1/kasir/monitor/screenshot/image/{pc_id}"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(img.status, StatusCode::OK);
    assert_eq!(img.headers.get("content-type").unwrap(), "image/png");
}
