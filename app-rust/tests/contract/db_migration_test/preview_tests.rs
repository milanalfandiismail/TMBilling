//! Kontrak pratinjau migrasi database.

use super::support::{fixture, login, preview, state};
use axum::http::StatusCode;
use serde_json::Value;

#[tokio::test]
async fn preview_mengenali_database_python_dan_selisih_skema() {
    let (_dir, st) = state("preview").await;
    let sesi = login(st.clone()).await;
    let bytes = std::fs::read(fixture("warnet_legacy.db")).unwrap();
    let (status, body) = preview(st, &sesi, &bytes).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["token"].as_str().unwrap().len(), 64);
    let p = &body["preview"];
    assert_eq!(p["tables"], 10, "{body}");
    assert!(
        p["missing_tables"].as_array().unwrap().len() >= 10,
        "{body}"
    );
    assert!(
        !p["missing_indexes"].as_array().unwrap().is_empty(),
        "{body}"
    );
    assert!(
        !p["missing_columns"].as_array().unwrap().is_empty(),
        "{body}"
    );
    assert_eq!(p["python_revision"], Value::Null);
}

#[tokio::test]
async fn preview_menerima_payload_lebih_dari_2mb() {
    let (_dir, st) = state("lebih-2mb").await;
    let sesi = login(st.clone()).await;
    let bytes = vec![0u8; 3 * 1024 * 1024];
    let (status, _body) = preview(st, &sesi, &bytes).await;
    assert_ne!(status, StatusCode::PAYLOAD_TOO_LARGE);
    assert_eq!(status, StatusCode::BAD_REQUEST);
}
