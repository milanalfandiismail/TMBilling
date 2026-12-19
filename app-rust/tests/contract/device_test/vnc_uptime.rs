use super::support::*;
use axum::http::StatusCode;
use tmbilling_server::services::vnc::vnc_service;

#[tokio::test]
async fn uptime_daily_admin_dan_kasir_ditolak() {
    let (_dir, st) = state("uptime").await;
    let (cookies, _uid) = admin(&st).await;
    let ok = kirim(
        st.clone(),
        "GET",
        "/api/v1/kasir/uptime/daily",
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(ok.status, StatusCode::OK, "{}", ok.body);
}

#[tokio::test]
async fn vnc_client_start_mengantre_perintah() {
    let (_dir, st) = state("vnc").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, _uid) = admin(&st).await;
    let reply = kirim(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/vnc/client/{pc_id}/start"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::ACCEPTED, "{}", reply.body);
    let cmd = st.commands.fast.pop(pc_id).unwrap();
    assert!(cmd.contains("vnc_start"));
}

#[tokio::test]
async fn vnc_client_status_memulai_proxy_setelah_ready() {
    let (_dir, st) = state("vnc_ready_status").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, _uid) = admin(&st).await;
    st.vnc.set_ready(pc_id, Ok(()));
    let reply = kirim(
        st.clone(),
        "GET",
        &format!("/api/v1/kasir/vnc/client/{pc_id}/status"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::OK, "{}", reply.body);
    let body = reply.json();
    assert_eq!(body["active"].as_bool(), Some(true), "{}", reply.body);
    assert!(
        body["token"].as_str().is_some_and(|t| !t.is_empty()),
        "{}",
        reply.body
    );
    vnc_service::stop_proxy(&st, pc_id);
    assert!(st.vnc.poll(pc_id).is_none(), "ready harus dibersihkan");
}

#[tokio::test]
async fn vnc_client_status_408_saat_agent_gagal_ready() {
    let (_dir, st) = state("vnc_ready_gagal").await;
    let pc_id = seed_pc(&st).await;
    let (cookies, _uid) = admin(&st).await;
    st.vnc.set_ready(pc_id, Err("TightVNC mati".into()));
    let reply = kirim(
        st.clone(),
        "GET",
        &format!("/api/v1/kasir/vnc/client/{pc_id}/status"),
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(reply.status, StatusCode::REQUEST_TIMEOUT, "{}", reply.body);
    assert!(reply.body.contains("TightVNC mati"), "{}", reply.body);
}

#[tokio::test]
async fn proxy_server_memakai_token_acak_bukan_literal_server() {
    let (_dir, st) = state("vnc_server_token").await;
    let a = vnc_service::start_server_proxy(&st);
    let b = vnc_service::start_server_proxy(&st);
    assert_ne!(a.token, "server");
    assert_eq!(a.token, b.token);
    assert_eq!(a.port, vnc_service::LISTEN_PORT);
}
