use axum::body::Bytes;
use axum::extract::{ConnectInfo, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;
use std::net::SocketAddr;

use crate::services::vnc::vnc_service;
use crate::utils::{http, logger};

use super::auth::{gerbang, peer_ip};
use super::helper::{ip_client, mac_of, pc_id_dari, salah, St};

pub async fn fast_poll(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let peer = peer_ip(&headers, peer);
    if let Err(res) = gerbang(&state, &headers, &peer).await {
        return res;
    }
    let data = http::parse_json(&body);
    let ip = match ip_client(&data, &peer) {
        Ok(v) => v,
        Err(e) => return salah(400, e),
    };
    let Some((pc_id, kode)) = pc_id_dari(&state, &ip, &mac_of(&data)).await else {
        return salah(404, "PC tidak dikenal");
    };
    let cmd = state.commands.fast.pop(pc_id);
    if let Some(c) = &cmd {
        logger::rec(
            "system",
            "FAST_COMMAND_DISPATCHED",
            &format!("Perintah cepat [{c}] diambil oleh PC {kode} ({ip})"),
        );
    }
    // Klien mem-parse objek JSON (vnc_start) dari field ini; kalau dikirim sebagai
    // string, cabang as_str() menang dan perintah VNC tidak pernah dieksekusi.
    let command = cmd.map(|c| {
        serde_json::from_str::<serde_json::Value>(&c).unwrap_or(serde_json::Value::String(c))
    });
    http::json(200, json!({"success": true, "command": command}))
}

pub async fn vnc_ready(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let peer = peer_ip(&headers, peer);
    if let Err(res) = gerbang(&state, &headers, &peer).await {
        return res;
    }
    let data = http::parse_json(&body);
    let ip = match ip_client(&data, &peer) {
        Ok(v) => v,
        Err(e) => return salah(400, e),
    };
    let Some((pc_id, kode)) = pc_id_dari(&state, &ip, &mac_of(&data)).await else {
        logger::rec(
            "system",
            "VNC_READY_REJECTED",
            &format!("Laporan VNC ready ditolak: PC tidak dikenal (IP={ip})"),
        );
        return salah(404, "PC tidak dikenal");
    };
    let ready = data.get("ready").and_then(|v| v.as_bool()).unwrap_or(true);
    let hasil = if ready {
        logger::rec(
            "system",
            "VNC_CLIENT_READY",
            &format!("Client PC {kode} melaporkan VNC server aktif di port 5900"),
        );
        Ok(())
    } else {
        let err = data.get("error").and_then(|v| v.as_str()).unwrap_or("-");
        logger::rec(
            "system",
            "VNC_CLIENT_FAILED",
            &format!("Client PC {kode} gagal mengaktifkan VNC: {err}"),
        );
        Err(err.to_string())
    };
    state.vnc.set_ready(pc_id, hasil);
    http::json(
        200,
        json!({"success": true, "message": "Status VNC ready diperbarui"}),
    )
}

pub async fn vnc_stopped(
    State(state): St,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let peer = peer_ip(&headers, peer);
    if let Err(res) = gerbang(&state, &headers, &peer).await {
        return res;
    }
    let data = http::parse_json(&body);
    let ip = match ip_client(&data, &peer) {
        Ok(v) => v,
        Err(e) => return salah(400, e),
    };
    let Some((pc_id, kode)) = pc_id_dari(&state, &ip, &mac_of(&data)).await else {
        return salah(404, "PC tidak dikenal");
    };
    vnc_service::stop_proxy(&state, pc_id);
    logger::rec(
        "system",
        "VNC_CLIENT_STOPPED",
        &format!("Client PC {kode} melaporkan VNC server telah dihentikan"),
    );
    http::json(
        200,
        json!({"success": true, "message": "Status VNC stopped diperbarui"}),
    )
}
