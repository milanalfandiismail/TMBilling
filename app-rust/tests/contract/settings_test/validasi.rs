use super::*;

#[tokio::test]
async fn put_generik_menolak_key_di_luar_allowlist() {
    let (_dir, st) = state("allowlist").await;
    let admin = login(st.clone(), "admin", "rahasia123").await;
    let csrf = cookie_of(&admin.headers, "csrf_token").unwrap();
    let cookie = format!(
        "tm_session={}; csrf_token={csrf}",
        cookie_of(&admin.headers, "tm_session").unwrap()
    );
    let reply = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/settings/kasir_id",
        &cookie,
        Some(&csrf),
        Some(json!({"value": "1"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);

    let reply = send(
        st,
        "PUT",
        "/api/v1/kasir/settings/warnet_title",
        &cookie,
        Some(&csrf),
        Some(json!({"value": "Warnet Baru"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
}

#[tokio::test]
async fn apikey_dan_timezone_divalidasi() {
    let (_dir, st) = state("validasi").await;
    let admin = login(st.clone(), "admin", "rahasia123").await;
    let csrf = cookie_of(&admin.headers, "csrf_token").unwrap();
    let cookie = format!(
        "tm_session={}; csrf_token={csrf}",
        cookie_of(&admin.headers, "tm_session").unwrap()
    );

    let reply = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/settings/apikey",
        &cookie,
        Some(&csrf),
        Some(json!({"value": "abc"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);

    let reply = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/settings/timezone",
        &cookie,
        Some(&csrf),
        Some(json!({"value": "Mars/Olympus"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);

    let reply = send(
        st,
        "PUT",
        "/api/v1/kasir/settings/timezone",
        &cookie,
        Some(&csrf),
        Some(json!({"value": "Asia/Jakarta"})),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
}

#[tokio::test]
async fn regenerate_token_memberi_token_panjang() {
    let (_dir, st) = state("token").await;
    let admin = login(st.clone(), "admin", "rahasia123").await;
    let csrf = cookie_of(&admin.headers, "csrf_token").unwrap();
    let cookie = format!(
        "tm_session={}; csrf_token={csrf}",
        cookie_of(&admin.headers, "tm_session").unwrap()
    );
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/settings/ip-whitelist/regenerate-token",
        &cookie,
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let body: Value = serde_json::from_str(&reply.body).unwrap();
    assert!(
        body["token"].as_str().unwrap().len() >= 20,
        "{}",
        reply.body
    );
}
