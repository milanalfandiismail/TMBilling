use std::sync::Arc;

use axum::http::StatusCode;
use serde_json::{json, Value};
use tmbilling_server::state::AppState;

use crate::support::send;

/// Grup "vip" + paket 60 menit Rp 8.000 + satu PC kosong di grup yang sama.
pub(crate) async fn siapkan(st: Arc<AppState>, cookies: &str, csrf: &str) -> (i64, i64) {
    let grup = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/grup/",
        cookies,
        Some(csrf),
        Some(json!({ "nama": "vip", "warna": "#123456" })),
    )
    .await;
    assert_eq!(grup.status, StatusCode::CREATED, "{}", grup.body);
    let paket = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/paket/",
        cookies,
        Some(csrf),
        Some(json!({
            "nama": "Paket 1 Jam", "durasi_menit": 60, "harga": 8000, "grup": "vip"
        })),
    )
    .await;
    assert_eq!(paket.status, StatusCode::CREATED, "{}", paket.body);
    let pc = send(
        st,
        "POST",
        "/api/v1/kasir/pc/",
        cookies,
        Some(csrf),
        Some(json!({
            "kode": "PC-01", "nama": "PC-01", "ip_address": "192.168.1.10", "grup": "vip"
        })),
    )
    .await;
    assert_eq!(pc.status, StatusCode::CREATED, "{}", pc.body);
    (
        paket.json()["id"].as_i64().unwrap(),
        pc.json()["pc"]["id"].as_i64().unwrap(),
    )
}

pub(crate) async fn buka_guest(
    st: Arc<AppState>,
    cookies: &str,
    csrf: &str,
    paket_id: i64,
) -> (i64, Value) {
    let reply = send(
        st,
        "POST",
        "/api/v1/kasir/sesi/buka-guest",
        cookies,
        Some(csrf),
        Some(json!({
            "pc_kode": "PC-01", "paket_id": paket_id, "nama_guest": "Budi",
            "metode_pembayaran": "Tunai"
        })),
    )
    .await;
    assert_eq!(reply.status, StatusCode::CREATED, "{}", reply.body);
    let v = reply.json();
    (v["sesi_id"].as_i64().unwrap(), v)
}

pub(crate) async fn hitung(st: &AppState, sql: &str, id: i64) -> i64 {
    sqlx::query_scalar::<_, i64>(sql)
        .bind(id)
        .fetch_one(&st.pool)
        .await
        .unwrap()
}
