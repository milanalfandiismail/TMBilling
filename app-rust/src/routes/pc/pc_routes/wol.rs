use super::common::St;
use crate::middleware::auth::{shift_required, Kasir};
use crate::repositories::pc as pc_repo;
use crate::services::pc::pc_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::State;
use axum::response::Response;
use serde_json::{json, Value};

pub async fn wol(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let data: Value = http::parse_json(&body);
    let ids: Vec<i64> = data
        .get("pc_ids")
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_i64).collect())
        .unwrap_or_default();
    let macs: Vec<String> = data
        .get("mac_addresses")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(Value::as_str)
                .map(str::to_string)
                .collect()
        })
        .unwrap_or_default();
    if ids.is_empty() && macs.is_empty() {
        return http::err(400, "Tidak ada pc_ids atau mac_addresses yang diberikan");
    }
    let mut ok = Vec::new();
    let mut errors = Vec::new();
    for id in &ids {
        match pc_repo::get_by_id(&state.pool, *id).await {
            Ok(Some(pc)) => match pc.mac_address.clone() {
                Some(mac) if !mac.is_empty() => {
                    match pc_service::send_magic_packet_with_ip(&mac, pc.ip_address.as_deref()) {
                        Ok(()) => ok.push(pc.kode.clone()),
                        Err(e) => errors.push(format!("{}: {e}", pc.kode)),
                    }
                }
                _ => errors.push(format!("{} tidak memiliki MAC Address", pc.kode)),
            },
            Ok(None) => errors.push(format!("PC {id} tidak ditemukan")),
            Err(e) => errors.push(e.to_string()),
        }
    }
    for mac in &macs {
        match pc_service::send_magic_packet(mac) {
            Ok(()) => ok.push(mac.clone()),
            Err(e) => errors.push(e),
        }
    }
    if !ok.is_empty() {
        crate::utils::logger::audit_json(
            &kasir.user.username,
            "WOL_PACKET",
            &format!("Magic Packet terkirim ke {} target", ok.len()),
            None,
            "",
            "",
            json!({"sukses": ok, "gagal": errors}),
        );
    }
    let satuan = if !ids.is_empty() { "PC" } else { "MAC" };
    http::json(
        200,
        json!({
            "success": true,
            "message": format!("Magic Packet terkirim ke {} {satuan}", ok.len()),
            "result": {"success": ok, "errors": errors},
        }),
    )
}
