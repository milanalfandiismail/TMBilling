use super::support::*;
use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn admin_terakhir_dan_user_ber_shift_tidak_bisa_dihapus() {
    let (_dir, st) = state("hapus").await;
    let reply = login(st.clone(), "admin", "rahasia123").await;
    let session = cookie_of(&reply.headers, "tm_session").unwrap();
    let csrf = cookie_of(&reply.headers, "csrf_token").unwrap();
    let cookies = format!("tm_session={session}; csrf_token={csrf}");
    let admin_id: (i64,) = sqlx::query_as("SELECT id FROM user WHERE username = 'admin'")
        .fetch_one(&st.pool)
        .await
        .unwrap();

    // Admin yang sedang login tidak boleh menghapus akunnya sendiri, sekalipun ia admin terakhir.
    let akun_sendiri = send(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/user/{}", admin_id.0),
        &cookies,
        Some(&csrf),
        Some(json!({"confirm": "admin"})),
    )
    .await;
    assert_eq!(
        akun_sendiri.status,
        StatusCode::FORBIDDEN,
        "{}",
        akun_sendiri.body
    );
    assert!(
        akun_sendiri.body.contains("sedang login"),
        "{}",
        akun_sendiri.body
    );

    add_user(&st, "kasir2", "kasir").await;
    let kasir_id: (i64,) = sqlx::query_as("SELECT id FROM user WHERE username = 'kasir2'")
        .fetch_one(&st.pool)
        .await
        .unwrap();
    sqlx::query(
        "INSERT INTO shift_record (kasir_id, waktu_mulai, modal_awal, total_billing, total_kantin, \
         total_qris, total_refund, status) VALUES (?, '2026-01-01 08:00:00', 0, 0, 0, 0, 0, 'SELESAI')",
    )
    .bind(kasir_id.0)
    .execute(&st.pool)
    .await
    .unwrap();

    let with_shift = send(
        st,
        "DELETE",
        &format!("/api/v1/kasir/user/{}", kasir_id.0),
        &cookies,
        Some(&csrf),
        Some(json!({"confirm": "kasir2"})),
    )
    .await;
    assert_eq!(
        with_shift.status,
        StatusCode::BAD_REQUEST,
        "{}",
        with_shift.body
    );
    assert!(
        with_shift.body.contains("riwayat shift"),
        "{}",
        with_shift.body
    );
}
