use super::support::*;
use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn member_crud_dan_tambah_waktu() {
    let (_dir, st) = state("member").await;
    let (admin_cookie, admin_csrf) = admin(st.clone()).await;

    sqlx::query("INSERT INTO grup (nama, warna, keterangan, aktif, dibuat_pada) VALUES ('reguler', '#888888', '', 1, '2026-01-01 00:00:00')")
        .execute(&st.pool)
        .await
        .unwrap();
    sqlx::query(
        "INSERT INTO paket (nama, durasi_menit, harga, kadaluarsa_hari, grup_id, aktif) \
         VALUES ('1 Jam', 60, 8000, 30, 1, 1)",
    )
    .execute(&st.pool)
    .await
    .unwrap();

    let dibuat = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/member",
        &admin_cookie,
        Some(&admin_csrf),
        Some(
            json!({"username": "member1", "password": "rahasia123", "nama_lengkap": "Member Satu"}),
        ),
    )
    .await;
    assert_eq!(dibuat.status, StatusCode::CREATED, "{}", dibuat.body);

    let daftar = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/member?q=member1",
        &admin_cookie,
        None,
        None,
    )
    .await;
    assert_eq!(daftar.status, StatusCode::OK, "{}", daftar.body);
    let data = daftar.json();
    assert_eq!(data["total"].as_i64(), Some(1), "{data}");
    assert_eq!(data["members"][0]["username"], "member1");
    let member_id = data["members"][0]["id"].as_i64().unwrap();

    let topup = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/member/tambah-waktu",
        &admin_cookie,
        Some(&admin_csrf),
        Some(json!({"member_id": member_id, "selections": [{"paket_id": 1, "qty": 2}]})),
    )
    .await;
    assert_eq!(topup.status, StatusCode::OK, "{}", topup.body);
    assert_eq!(topup.json()["message"], "Waktu berhasil ditambah");

    let saldo: i64 = sqlx::query_scalar("SELECT waktu_tersimpan FROM member WHERE id = ?")
        .bind(member_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(saldo, 120);

    let arsip = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/member/{member_id}/archive"),
        &admin_cookie,
        Some(&admin_csrf),
        None,
    )
    .await;
    assert_eq!(arsip.status, StatusCode::OK, "{}", arsip.body);
    let aktif: i64 = sqlx::query_scalar("SELECT aktif FROM member WHERE id = ?")
        .bind(member_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(aktif, 0);
}
