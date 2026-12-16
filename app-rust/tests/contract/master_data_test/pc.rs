use axum::http::StatusCode;
use serde_json::json;

use super::common::{send, state};
use super::fixtures::{admin_session, buat_grup, buat_pc};
#[tokio::test]
async fn hapus_pc_melepas_sesi_dan_menghapus_screenshot() {
    let (_dir, st) = state("hapus_pc").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    buat_grup(st.clone(), &cookies, &csrf, "vip").await;
    let pc_id = buat_pc(st.clone(), &cookies, &csrf, "PC-7", "192.168.1.17").await;

    let sesi_id: i64 = sqlx::query_scalar(
        "INSERT INTO sesi (tipe, pc_id, status, is_afk) VALUES ('guest', ?, 'aktif', 0) RETURNING id",
    )
    .bind(pc_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();

    let shot = st.cfg.root.join("instance/uploads/screenshots/PC-7.png");
    std::fs::create_dir_all(shot.parent().unwrap()).unwrap();
    std::fs::write(&shot, b"png").unwrap();

    let reply = send(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/pc/{pc_id}"),
        &cookies,
        Some(&csrf),
        Some(json!({ "confirm": "pc-7" })),
    )
    .await;
    // Sesi aktif menahan hapus; akhiri sesi dulu seperti alur kasir.
    assert_eq!(reply.status, StatusCode::BAD_REQUEST, "{}", reply.body);

    sqlx::query("UPDATE sesi SET status = 'selesai' WHERE id = ?")
        .bind(sesi_id)
        .execute(&st.pool)
        .await
        .unwrap();
    let reply = send(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/pc/{pc_id}"),
        &cookies,
        Some(&csrf),
        Some(json!({ "confirm": "pc-7" })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);

    let pc_id_kolom: Option<i64> = sqlx::query_scalar("SELECT pc_id FROM sesi WHERE id = ?")
        .bind(sesi_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(pc_id_kolom, None, "riwayat sesi tetap ada tanpa pc_id");
    assert!(!shot.exists(), "screenshot PC ikut dihapus");
}

#[tokio::test]
async fn urutan_pc_natural_bukan_leksikal() {
    let (_dir, st) = state("urut_pc").await;
    let (cookies, csrf) = admin_session(st.clone()).await;
    buat_grup(st.clone(), &cookies, &csrf, "vip").await;
    buat_pc(st.clone(), &cookies, &csrf, "PC-10", "192.168.1.20").await;
    buat_pc(st.clone(), &cookies, &csrf, "PC-2", "192.168.1.12").await;

    let reply = send(st, "GET", "/api/v1/kasir/pc/", &cookies, None, None).await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let list = reply.json();
    let urutan: Vec<String> = list["pc_list"]
        .as_array()
        .unwrap()
        .iter()
        .map(|p| p["kode"].as_str().unwrap().to_string())
        .collect();
    assert_eq!(urutan, vec!["PC-2", "PC-10"]);
}
