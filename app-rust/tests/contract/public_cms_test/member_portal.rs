use super::*;

#[tokio::test]
async fn member_portal_profil_update_dan_sanitasi() {
    let (_dir, st) = state("mem_portal").await;

    // Seed grup & member
    let grup_id: i64 = sqlx::query_scalar(
        "INSERT INTO grup (nama, warna, keterangan, aktif) VALUES ('reguler', '#888888', '', 1) RETURNING id",
    )
    .fetch_one(&st.pool)
    .await
    .unwrap();

    let pass = tmbilling_server::models::user::hash_password("member123");
    let member_id: i64 = sqlx::query_scalar(
        "INSERT INTO member (username, password_hash, nama_lengkap, email, no_hp, grup_id, aktif, dibuat_pada, waktu_tersimpan) \
         VALUES ('member01', ?, 'Member Asli', 'asli@tm.id', '08123456789', ?, 1, '2026-01-01 00:00:00', 120) RETURNING id",
    )
    .bind(&pass)
    .bind(grup_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();

    // Login via portal publik (memerlukan CSRF double-submit)
    let csrf_tok = "test_csrf_token_secret_123456";
    let csrf_cookie = format!("csrf_token={csrf_tok}");
    let login_res = send(
        st.clone(),
        "POST",
        "/member/login",
        &csrf_cookie,
        Some(csrf_tok),
        Some(json!({"username": "member01", "password": "member123"})),
    )
    .await;
    assert_eq!(login_res.status, StatusCode::OK, "{}", login_res.body);
    let cookie_val = cookie_of(&login_res.headers, "tm_member").unwrap_or_default();
    assert!(!cookie_val.is_empty(), "tm_member cookie must exist");

    let member_cookies = format!("tm_member={cookie_val}; csrf_token={csrf_tok}");

    // Update profil via cookie
    let update_res = send(
        st.clone(),
        "POST",
        "/member/profile/update",
        &member_cookies,
        Some(csrf_tok),
        Some(json!({
            "nama_lengkap": "Member Diperbarui",
            "email": "baru@tm.id",
            "no_hp": "08999999999"
        })),
    )
    .await;
    assert_eq!(update_res.status, StatusCode::OK, "{}", update_res.body);

    let (nama, email): (Option<String>, Option<String>) =
        sqlx::query_as("SELECT nama_lengkap, email FROM member WHERE id = ?")
            .bind(member_id)
            .fetch_one(&st.pool)
            .await
            .unwrap();
    assert_eq!(nama.as_deref(), Some("Member Diperbarui"));
    assert_eq!(email.as_deref(), Some("baru@tm.id"));
}

#[tokio::test]
async fn member_portal_tolak_mutasi_tanpa_csrf() {
    let (_dir, st) = state("mem_csrf").await;

    let page = send(st.clone(), "GET", "/member/login", "", None, None).await;
    assert_eq!(page.status, StatusCode::OK);
    let tok = cookie_of(&page.headers, "csrf_token").expect("cookie csrf dari halaman member");
    let cookie = format!("csrf_token={tok}");

    let update = send(
        st.clone(),
        "POST",
        "/member/profile/update",
        &cookie,
        None,
        Some(json!({"nama_lengkap": "Tanpa CSRF"})),
    )
    .await;
    assert_eq!(update.status, StatusCode::BAD_REQUEST, "{}", update.body);

    let logout = send(st.clone(), "POST", "/member/logout", &cookie, None, None).await;
    assert_eq!(logout.status, StatusCode::BAD_REQUEST, "{}", logout.body);

    let login = send(
        st.clone(),
        "POST",
        "/member/login",
        &cookie,
        None,
        Some(json!({"username": "member01", "password": "member123"})),
    )
    .await;
    assert_eq!(login.status, StatusCode::BAD_REQUEST, "{}", login.body);
}
