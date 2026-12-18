use super::support::*;
use axum::http::StatusCode;
use serde_json::Value;

#[tokio::test]
async fn server_monitor_status_dan_lhm_status() {
    let (_dir, st) = state("srv_mon").await;
    let (cookies, _uid) = admin(&st).await;

    let res = kirim(
        st.clone(),
        "GET",
        "/api/v1/kasir/server-monitor",
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(res.status, StatusCode::OK, "{}", res.body);
    let val: Value = serde_json::from_str(&res.body).unwrap();
    assert_eq!(val["success"], true);
    assert!(val["data"].get("cpu").is_some());
    assert!(val["data"].get("ram").is_some());

    let lhm = kirim(
        st.clone(),
        "GET",
        "/api/v1/kasir/server-monitor/lhm/status",
        None,
        &cookies,
        None,
    )
    .await;
    assert_eq!(lhm.status, StatusCode::OK, "{}", lhm.body);
}
