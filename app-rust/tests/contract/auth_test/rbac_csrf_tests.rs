use super::support::*;
use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn kasir_tidak_boleh_endpoint_admin() {
    let (_dir, st) = state("rbac").await;
    add_user(&st, "kasir1", "kasir").await;
    let reply = login(st.clone(), "kasir1", "rahasia123").await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let session = cookie_of(&reply.headers, "tm_session").unwrap();
    let csrf = cookie_of(&reply.headers, "csrf_token").unwrap();
    let list = send(
        st,
        "GET",
        "/api/v1/kasir/user/",
        &format!("tm_session={session}; csrf_token={csrf}"),
        None,
        None,
    )
    .await;
    assert_eq!(list.status, StatusCode::FORBIDDEN);
    assert!(list.body.contains("Hanya Admin"), "{}", list.body);
}

#[tokio::test]
async fn mutasi_tanpa_csrf_ditolak() {
    let (_dir, st) = state("csrf").await;
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/auth/login",
        "",
        None,
        Some(json!({"username": "admin", "password": "rahasia123"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST);
    assert!(reply.body.contains("CSRF"), "{}", reply.body);
}
