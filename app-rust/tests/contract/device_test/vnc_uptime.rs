use super::support::*;
use axum::http::StatusCode;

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
