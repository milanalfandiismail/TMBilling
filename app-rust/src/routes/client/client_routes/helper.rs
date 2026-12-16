use axum::extract::State;
use axum::response::Response;
use serde_json::{json, Value};
use std::sync::Arc;

use crate::state::AppState;
use crate::utils::http;

pub(super) type St = State<Arc<AppState>>;

pub(super) fn ip_client(data: &Value, peer: &str) -> Result<String, String> {
    let mut claimed = data
        .get("ip_address")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if claimed.eq_ignore_ascii_case("unknown") {
        claimed.clear();
    }
    if peer == "127.0.0.1" || peer == "::1" || peer == "localhost" {
        return Ok(if claimed.is_empty() {
            peer.to_string()
        } else {
            claimed
        });
    }
    if !claimed.is_empty() && claimed != peer {
        return Err("IP client tidak cocok dengan koneksi".into());
    }
    Ok(peer.to_string())
}

pub(super) fn mac_of(data: &Value) -> String {
    data.get("mac_address")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_uppercase()
        .trim()
        .to_string()
}

pub(super) fn salah(status: u16, msg: impl Into<String>) -> Response {
    http::json(status, json!({"success": false, "error": msg.into()}))
}

pub(super) async fn pc_id_dari(st: &AppState, ip: &str, mac: &str) -> Option<(i64, String)> {
    if let Ok(Some(meta)) = st.pc_network.resolve(&st.pool, ip, Some(mac)).await {
        return Some((meta.id, meta.kode));
    }
    if let Ok(Some(pc)) = crate::repositories::pc::find_aktif_by_ip(&st.pool, ip).await {
        return Some((pc.id, pc.kode));
    }
    let m = mac.replace([':', '-', ' '], "").to_uppercase();
    if let Ok(Some(pc)) = crate::repositories::pc::find_by_mac(&st.pool, &m).await {
        return Some((pc.id, pc.kode));
    }
    None
}
