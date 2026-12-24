use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::services::report::report_service;
use tmbilling_server::state::AppState;

#[tokio::test]
async fn harian_menggabungkan_query_paralel() {
    let dir = std::env::temp_dir().join(format!("tm_rep_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    let h = report_service::harian(&st, None).await.ok().expect("harian gagal");
    assert_eq!(h["total_pendapatan"], 0);
    assert_eq!(h["total_sesi"], 0);
    assert_eq!(h["sesi_aktif"], 0);
    assert!(h["tanggal"].is_string());
    let _ = std::fs::remove_dir_all(&dir);
}
