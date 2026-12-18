use axum::http::StatusCode;
use serde_json::json;

use super::common::{send, send_raw, state};
use super::fixtures::{admin_session, buat_menu};
#[tokio::test]
async fn buat_menu_dengan_nama_di_arsip_menghidupkan_ulang() {
    let (_dir, st) = state("menu_restore").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let menu_id = buat_menu(st.clone(), &cookies, &csrf, "Kopi Hitam", 5).await;

    let reply = send(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/menu/{menu_id}"),
        &cookies,
        Some(&csrf),
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);

    let reply = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/menu",
        &cookies,
        Some(&csrf),
        Some(json!({ "nama": "Kopi Hitam", "harga": 7000, "stok": 9 })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    let data = reply.json()["data"].clone();
    assert_eq!(
        data["id"].as_i64(),
        Some(menu_id),
        "baris arsip dipakai ulang"
    );
    assert_eq!(data["harga"].as_i64(), Some(7000));
    assert_eq!(data["stok"].as_i64(), Some(9));
    assert_eq!(data["is_active"].as_bool(), Some(true));
}

#[tokio::test]
async fn tambah_stok_menu_unlimited_ditolak() {
    let (_dir, st) = state("stok_unlimited").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let menu_id = buat_menu(st.clone(), &cookies, &csrf, "Es Teh", -1).await;

    let reply = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/menu/{menu_id}/tambah-stok"),
        &cookies,
        Some(&csrf),
        Some(json!({ "jumlah_tambah": 5 })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);
    assert!(reply.body.contains("Unlimited"), "{}", reply.body);
}

#[tokio::test]
async fn checkout_tunai_kurang_ditolak_lalu_stok_berkurang() {
    let (_dir, st) = state("checkout").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    let menu_id = buat_menu(st.clone(), &cookies, &csrf, "Mie Goreng", 10).await;

    let body = json!({
        "cart_items": [{ "menu_id": menu_id, "jumlah": 2 }],
        "metode_pembayaran": "Tunai",
        "tunai": 1000,
    });
    let reply = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/menu/checkout",
        &cookies,
        Some(&csrf),
        Some(body.clone()),
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);

    let mut cukup = body.clone();
    cukup["tunai"] = json!(20000);
    let reply = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/menu/checkout",
        &cookies,
        Some(&csrf),
        Some(cukup),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let stok: i64 = sqlx::query_scalar("SELECT stok FROM menu_item WHERE id = ?")
        .bind(menu_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(stok, 8, "stok terpotong sesuai kuantitas");
}

#[tokio::test]
async fn upload_gambar_bukan_gambar_ditolak() {
    let (_dir, st) = state("upload_menu").await;
    let (cookies, csrf) = admin_session(st.clone()).await;

    let boundary = "----tmtest";
    let mut body = Vec::new();
    body.extend_from_slice(
        format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"nama\"\r\n\r\nRoti Bakar\r\n\
             --{boundary}\r\nContent-Disposition: form-data; name=\"harga\"\r\n\r\n9000\r\n\
             --{boundary}\r\nContent-Disposition: form-data; name=\"stok\"\r\n\r\n4\r\n"
        )
        .as_bytes(),
    );
    body.extend_from_slice(
        format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"gambar\"; filename=\"palsu.png\"\r\nContent-Type: image/png\r\n\r\n"
        )
        .as_bytes(),
    );
    body.extend_from_slice(b"ini bukan gambar sama sekali");
    body.extend_from_slice(format!("\r\n--{boundary}--\r\n").as_bytes());

    let reply = send_raw(
        st,
        "POST",
        "/api/v1/kasir/menu",
        &cookies,
        Some(&csrf),
        &format!("multipart/form-data; boundary={boundary}"),
        body,
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);
    assert!(
        reply.body.contains("File gambar tidak valid"),
        "{}",
        reply.body
    );
}
