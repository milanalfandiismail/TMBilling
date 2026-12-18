use super::support::*;
use axum::http::StatusCode;

#[tokio::test]
async fn remote_shutdown_mengantre_perintah() {
    let (_dir, st) = state("remote").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, kasir_id) = admin(&st).await;
    buka_shift(&st, kasir_id).await;
    let reply = kirim(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/monitor/remote/{pc_id}/shutdown"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    assert!(reply.json()["message"]
        .as_str()
        .unwrap()
        .contains("Shutdown"));
    assert_eq!(st.commands.regular.pop(pc_id).as_deref(), Some("shutdown"));
}

#[tokio::test]
async fn remote_update_mengantre_perintah() {
    let (_dir, st) = state("remote_update").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, kasir_id) = admin(&st).await;
    buka_shift(&st, kasir_id).await;
    let reply = kirim(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/monitor/remote/{pc_id}/update"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    assert_eq!(st.commands.regular.pop(pc_id).as_deref(), Some("update"));
}

#[tokio::test]
async fn remote_batch_update_ditolak() {
    let (_dir, st) = state("remote_update_batch").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, kasir_id) = admin(&st).await;
    buka_shift(&st, kasir_id).await;
    let reply = kirim(
        st.clone(),
        "POST",
        "/api/v1/kasir/monitor/remote/batch",
        Some(serde_json::json!({"pc_ids": [pc_id], "action": "update"})),
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn remote_afk_lock_dan_unlock_berhasil() {
    let (_dir, st) = state("afk").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, kasir_id) = admin(&st).await;
    buka_shift(&st, kasir_id).await;

    // Buat sesi aktif di PC
    let now = tmbilling_server::utils::time::now_db();
    let mulai = now.format("%Y-%m-%d %H:%M:%S").to_string();
    sqlx::query(
        "INSERT INTO sesi (pc_id, tipe, status, mulai_pada, durasi_beli_menit, menit_pause_total, nama_guest, total_bayar, is_admin, is_afk) \
         VALUES (?, 'guest', 'aktif', ?, 60, 0, 'Guest AFK', 10000, 0, 0)",
    )
    .bind(pc_id)
    .bind(&mulai)
    .execute(&st.pool)
    .await
    .unwrap();

    // Lock AFK dengan PIN
    let reply = kirim(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/monitor/remote/{pc_id}/afk-lock"),
        Some(serde_json::json!({"pin": "1234"})),
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);

    let is_afk: (i64, Option<String>) =
        sqlx::query_as("SELECT is_afk, afk_pin FROM sesi WHERE pc_id = ? AND status = 'aktif'")
            .bind(pc_id)
            .fetch_one(&st.pool)
            .await
            .unwrap();
    assert_eq!(is_afk.0, 1);
    assert!(is_afk.1.is_some(), "PIN harus tersimpan");

    // Unlock AFK
    let reply_unlock = kirim(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/monitor/remote/{pc_id}/afk-unlock"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply_unlock.status, StatusCode::OK, "{}", reply_unlock.body);

    let is_afk_after: (i64, Option<String>) =
        sqlx::query_as("SELECT is_afk, afk_pin FROM sesi WHERE pc_id = ? AND status = 'aktif'")
            .bind(pc_id)
            .fetch_one(&st.pool)
            .await
            .unwrap();
    assert_eq!(is_afk_after.0, 0);
    assert!(is_afk_after.1.is_none(), "PIN harus di-reset");
}
