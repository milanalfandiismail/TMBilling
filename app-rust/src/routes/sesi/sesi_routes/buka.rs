use crate::middleware::auth::{shift_required, Kasir};
use crate::services::sesi::sesi_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::{json, Value};

use super::helpers::{angka, gagal, teks, St};

pub async fn buka_guest(
    State(state): St,
    kasir: Kasir,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    match sesi_service::buka_guest(
        &state,
        teks(&v, "pc_kode"),
        angka(&v, "paket_id"),
        teks(&v, "nama_guest"),
        &kasir.user.username,
        teks(&v, "metode_pembayaran"),
    )
    .await
    {
        Ok(sesi) => {
            let sisa = sesi.sisa_menit(crate::utils::time::now_db());
            http::json(
                201,
                json!({
                    "success": true,
                    "sesi_id": sesi.id,
                    "token_sesi": sesi.token_sesi,
                    "sisa_menit": sisa,
                }),
            )
        }
        Err(e) => gagal(400, e),
    }
}

pub async fn buka_member(
    State(state): St,
    kasir: Kasir,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    let username = teks(&v, "username").unwrap_or("").to_string();
    match sesi_service::buka_member(
        &state,
        teks(&v, "pc_kode"),
        Some(&username),
        &kasir.user.username,
    )
    .await
    {
        Ok(sesi) => http::json(
            201,
            json!({
                "success": true,
                "message": format!("Sesi member {username} dibuka"),
                "sesi_id": sesi.id,
                "token_sesi": sesi.token_sesi,
                "waktu_tersimpan": sesi.waktu_tersimpan_awal,
            }),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn buka_guest_batch(
    State(state): St,
    kasir: Kasir,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    let kodes: Vec<String> = v
        .get("pc_kodes")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(Value::as_str)
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect()
        })
        .unwrap_or_default();
    if kodes.is_empty() {
        return gagal(
            400,
            "Daftar PC (pc_kodes) harus berupa array non-kosong".into(),
        );
    }
    let paket_id = match angka(&v, "paket_id") {
        Some(id) if id > 0 => id,
        _ => return gagal(400, "Paket harus dipilih".into()),
    };
    let prefix = teks(&v, "nama_guest_prefix").unwrap_or("Guest");
    let metode = teks(&v, "metode_pembayaran");
    let mut created = Vec::new();
    let mut errors = Vec::new();
    for (idx, kode) in kodes.iter().enumerate() {
        let nama = if kodes.len() > 1 && !prefix.contains('-') {
            format!("{prefix}-{}", idx + 1)
        } else if kodes.len() == 1 {
            prefix.to_string()
        } else {
            format!("{prefix} {}", idx + 1)
        };
        match sesi_service::buka_guest(
            &state,
            Some(kode),
            Some(paket_id),
            Some(&nama),
            &kasir.user.username,
            metode,
        )
        .await
        {
            Ok(sesi) => created.push(json!({
                "pc_kode": kode,
                "sesi_id": sesi.id,
                "token_sesi": sesi.token_sesi,
                "nama_guest": sesi.nama_guest,
            })),
            Err(e) => errors.push(json!({"pc_kode": kode, "error": e})),
        }
    }
    let total_success = created.len();
    let total_failed = errors.len();
    let status = if total_success == 0 { 400 } else { 201 };
    http::json(
        status,
        json!({
            "success": total_success > 0,
            "created": created,
            "errors": errors,
            "total_success": total_success,
            "total_failed": total_failed,
        }),
    )
}
