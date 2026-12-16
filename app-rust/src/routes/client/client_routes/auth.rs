use axum::http::HeaderMap;
use axum::response::Response;
use hmac::{Hmac, Mac};
use serde_json::json;
use sha2::Sha256;
use std::net::SocketAddr;

use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::{http, logger};

pub(crate) fn kunci_sama(kirim: &str, harapan: &str) -> bool {
    if kirim.is_empty() || harapan.is_empty() {
        return false;
    }
    let Ok(mut mac) = Hmac::<Sha256>::new_from_slice(harapan.as_bytes()) else {
        return false;
    };
    mac.update(kirim.as_bytes());
    let Ok(mut pembanding) = Hmac::<Sha256>::new_from_slice(harapan.as_bytes()) else {
        return false;
    };
    pembanding.update(harapan.as_bytes());
    mac.verify_slice(&pembanding.finalize().into_bytes())
        .is_ok()
}

/// IP peer: header proxy hanya dipercaya dari loopback.
pub(crate) fn peer_ip(headers: &HeaderMap, peer: SocketAddr) -> String {
    let remote = peer.ip().to_string();
    if headers.get("host").is_some() && (peer.ip().is_loopback()) {
        for name in ["cf-connecting-ip", "x-forwarded-for"] {
            if let Some(v) = headers.get(name).and_then(|v| v.to_str().ok()) {
                let first = v.split(',').next().unwrap_or("").trim();
                if !first.is_empty() {
                    return first.to_string();
                }
            }
        }
    }
    remote
}

pub(crate) async fn gerbang(
    st: &AppState,
    headers: &HeaderMap,
    peer: &str,
) -> Result<(), Response> {
    let kirim = headers
        .get("x-client-key")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let harapan = settings_service::client_api_key(st).await;
    if !kunci_sama(kirim, &harapan) {
        logger::rec(
            "system",
            "API_KEY_GAGAL",
            &format!("Invalid/Missing API Key from {peer}"),
        );
        let pc_id = st
            .pc_network
            .resolve(&st.pool, peer, None)
            .await
            .ok()
            .flatten()
            .map(|m| m.id);
        st.mismatch.record(peer, pc_id);
        return Err(http::json(
            401,
            json!({"error": "Akses ditolak. API Key tidak valid atau belum dikonfigurasi"}),
        ));
    }
    let pc_id = st
        .pc_network
        .resolve(&st.pool, peer, None)
        .await
        .ok()
        .flatten()
        .map(|m| m.id);
    st.mismatch.clear(peer, pc_id);
    Ok(())
}
