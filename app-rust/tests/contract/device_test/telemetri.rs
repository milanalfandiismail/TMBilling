use super::support::*;
use axum::body::Body;
use axum::extract::ConnectInfo;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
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
