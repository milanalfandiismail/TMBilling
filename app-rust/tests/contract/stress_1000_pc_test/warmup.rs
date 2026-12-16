use super::support::KUNCI;
use axum::http::StatusCode;
use serde_json::json;

pub(super) async fn warmup(client: &reqwest::Client, target_url: &str) {
    // Warmup 5 detik dengan 100 PC
    println!("\n>>> Tahap 1: Warmup 100 PC selama 3 detik...");
    for i in 1..=100 {
        let b3 = (i / 254) % 254;
        let b4 = (i % 254) + 1;
        let ip = format!("192.168.{}.{}", b3, b4);
        let mac = format!("00:1A:2B:3C:{:02X}:{:02X}", b3, b4);
        let res = client
            .post(target_url)
            .header("x-client-key", KUNCI)
            .header("cf-connecting-ip", &ip)
            .header("host", "127.0.0.1")
            .json(&json!({
                "ip_address": ip,
                "mac_address": mac,
                "role": "client"
            }))
            .send()
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
    }
    println!("Warmup selesai.");
}
