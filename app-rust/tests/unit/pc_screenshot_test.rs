use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::services::pc::pc_service;
use tmbilling_server::state::AppState;

#[tokio::test]
async fn screenshot_time_tz_sama_dengan_screenshot_time() {
    let dir = std::env::temp_dir().join(format!("tm_shot_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(dir.join("instance/uploads/screenshots")).unwrap();
    std::fs::write(dir.join("instance/uploads/screenshots/PC-1.png"), b"x").unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    let full = pc_service::screenshot_time(&st, "PC-1").await;
    let tz = tmbilling_server::services::settings::settings_service::active_timezone(&st).await;
    assert_eq!(full, pc_service::screenshot_time_tz(&st, "PC-1", &tz));
    assert!(full.is_some());
    assert!(pc_service::screenshot_time_tz(&st, "PC-2", &tz).is_none());
    let _ = std::fs::remove_dir_all(&dir);
}
