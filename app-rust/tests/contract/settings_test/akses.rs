use super::*;

#[tokio::test]
async fn kasir_hanya_melihat_payment_methods_admin_dapat_apikey() {
    let (_dir, st) = state("redaksi").await;
    add_user(&st, "kasir1", "kasir").await;

    let admin = login(st.clone(), "admin", "rahasia123").await;
    let admin_cookie = format!(
        "tm_session={}",
        cookie_of(&admin.headers, "tm_session").unwrap()
    );
    let reply = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/settings/",
        &admin_cookie,
        None,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let body: Value = serde_json::from_str(&reply.body).unwrap();
    assert!(
        body["settings"].get("client_api_key").is_some(),
        "{}",
        reply.body
    );

    let kasir = login(st.clone(), "kasir1", "rahasia123").await;
    assert_eq!(kasir.status, StatusCode::OK, "{}", kasir.body);
    let kasir_cookie = format!(
        "tm_session={}",
        cookie_of(&kasir.headers, "tm_session").unwrap()
    );
    let reply = send(
        st,
        "GET",
        "/api/v1/kasir/settings/",
        &kasir_cookie,
        None,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let body: Value = serde_json::from_str(&reply.body).unwrap();
    let keys: Vec<&String> = body["settings"].as_object().unwrap().keys().collect();
    assert_eq!(keys, vec![&"payment_methods".to_string()], "{}", reply.body);
}
