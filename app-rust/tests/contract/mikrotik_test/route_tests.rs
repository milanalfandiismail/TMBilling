//! Test route MikroTik.
use super::fake_ros::fake_ros;
use super::support::{cookie_of, login, send, state};
use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn test_koneksi_memakai_port_kustom() {
    let (port, _) = fake_ros(vec![vec![vec!["!done"]]]);
    let (_dir, st) = state("port").await;
    let admin = login(st.clone(), "admin", "rahasia123").await;
    assert_eq!(admin.status, StatusCode::OK, "{}", admin.body);
    let session = cookie_of(&admin.headers, "tm_session").unwrap();
    let csrf = cookie_of(&admin.headers, "csrf_token").unwrap();
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/mikrotik/test",
        &format!("tm_session={session}; csrf_token={csrf}"),
        Some(&csrf),
        Some(json!({
            "host": "127.0.0.1",
            "port": port.to_string(),
            "username": "admin",
            "password": "x",
        })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
}
