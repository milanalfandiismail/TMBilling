use super::support::*;
use axum::http::StatusCode;

#[tokio::test]
async fn login_benar_memberi_cookie_sesi_dan_cek_logged_in() {
    let (_dir, st) = state("ok").await;
    let reply = login(st.clone(), "admin", "rahasia123").await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    assert!(reply.body.contains("\"success\":true"), "{}", reply.body);
    let session = cookie_of(&reply.headers, "tm_session").expect("cookie sesi");
    let csrf = cookie_of(&reply.headers, "csrf_token").expect("csrf baru");

    let check = send(
        st,
        "GET",
        "/api/v1/kasir/auth/check",
        &format!("tm_session={session}"),
        None,
        None,
    )
    .await;
    assert_eq!(check.status, StatusCode::OK);
    assert!(check.body.contains("\"logged_in\":true"), "{}", check.body);
    assert!(check.body.contains("\"role\":\"admin\""));
    assert!(!csrf.is_empty());
}

#[tokio::test]
async fn logout_menghapus_cookie_sesi() {
    let (_dir, st) = state("logout").await;
    let reply = login(st.clone(), "admin", "rahasia123").await;
    let session = cookie_of(&reply.headers, "tm_session").unwrap();
    let csrf = cookie_of(&reply.headers, "csrf_token").unwrap();
    let out = send(
        st,
        "POST",
        "/api/v1/kasir/auth/logout",
        &format!("tm_session={session}; csrf_token={csrf}"),
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(out.status, StatusCode::OK, "{}", out.body);
    let cleared = out
        .headers
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .any(|c| c.starts_with("tm_session=;") && c.contains("Max-Age=0"));
    assert!(cleared, "cookie sesi harus dikosongkan");
}

#[tokio::test]
async fn halaman_kasir_menerbitkan_ulang_cookie_csrf_yang_hilang() {
    let (_dir, st) = state("csrf_heal").await;
    let reply = login(st.clone(), "admin", "rahasia123").await;
    let session = cookie_of(&reply.headers, "tm_session").expect("cookie sesi");

    // Browser membuang cookie csrf (session cookie); tm_session tetap hidup.
    let page = send(
        st.clone(),
        "GET",
        "/kasir/",
        &format!("tm_session={session}"),
        None,
        None,
    )
    .await;
    assert_eq!(page.status, StatusCode::OK, "{}", page.body);
    let csrf = cookie_of(&page.headers, "csrf_token").expect("cookie csrf diterbitkan ulang");
    let raw = page
        .headers
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .find(|c| c.starts_with("csrf_token="))
        .unwrap();
    assert!(raw.contains("Max-Age=86400"), "{raw}");
    assert!(
        page.body.contains(&csrf),
        "meta csrf harus sama dengan cookie"
    );

    let logout = send(
        st,
        "POST",
        "/api/v1/kasir/auth/logout",
        &format!("tm_session={session}; csrf_token={csrf}"),
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(logout.status, StatusCode::OK, "{}", logout.body);
}

#[tokio::test]
async fn error_db_tidak_menghapus_cookie_sesi() {
    let (_dir, st) = state("db_error").await;
    let reply = login(st.clone(), "admin", "rahasia123").await;
    let session = cookie_of(&reply.headers, "tm_session").expect("cookie sesi");
    let csrf = cookie_of(&reply.headers, "csrf_token").expect("cookie csrf");
    st.pool.close().await;

    let check = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/auth/check",
        &format!("tm_session={session}"),
        None,
        None,
    )
    .await;
    assert_eq!(check.status, StatusCode::INTERNAL_SERVER_ERROR, "{}", check.body);
    let cleared = check
        .headers
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .any(|c| c.starts_with("tm_session="));
    assert!(!cleared, "error DB tidak boleh menghapus cookie sesi");

    let logout = send(
        st,
        "POST",
        "/api/v1/kasir/auth/logout",
        &format!("tm_session={session}; csrf_token={csrf}"),
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(logout.status, StatusCode::INTERNAL_SERVER_ERROR, "{}", logout.body);
    let cleared = logout
        .headers
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .any(|c| c.starts_with("tm_session="));
    assert!(!cleared, "error DB guard tidak boleh menghapus cookie sesi");
}