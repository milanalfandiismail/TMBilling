use crate::middleware::auth::{shift_required, Kasir};
use crate::services::sesi::sesi_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::{json, Value};

use super::helpers::{angka, gagal, teks, St};

pub async fn tambah_waktu_batch(
    State(state): St,
    kasir: Kasir,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    let sesi_ids: Vec<i64> = v
        .get("sesi_ids")
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_i64).collect())
        .unwrap_or_default();
    if sesi_ids.is_empty() {
        return gagal(
            400,
            "Daftar sesi (sesi_ids) harus berupa array non-kosong".into(),
        );
    }
    let default_paket = angka(&v, "paket_id");
    let default_qty = angka(&v, "qty").unwrap_or(1);
    let selections: Vec<(i64, i64)> = v
        .get("selections")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|s| Some((angka(s, "paket_id")?, angka(s, "qty").unwrap_or(1))))
                .collect()
        })
        .unwrap_or_default();
    if selections.is_empty() && default_paket.is_none() {
        return gagal(400, "Paket belum dipilih".into());
    }
    // Pilihan paket berlaku untuk semua sesi; paket_id tunggal tetap didukung.
    let paket_dipakai: Vec<(i64, i64)> = if selections.is_empty() {
        match default_paket {
            Some(p) => vec![(p, default_qty)],
            None => return gagal(400, "Paket belum dipilih".into()),
        }
    } else {
        selections
    };
    let mut entries = Vec::new();
    for id in &sesi_ids {
        for (paket_id, qty) in &paket_dipakai {
            entries.push((*id, *paket_id, *qty));
        }
    }
    match sesi_service::tambah_waktu_batch(
        &state,
        entries,
        teks(&v, "metode_pembayaran"),
        &kasir.user.username,
        teks(&v, "client_request_id"),
    )
    .await
    {
        Ok(()) => http::json(
            200,
            json!({
                "success": true,
                "success_ids": sesi_ids,
                "errors": [],
                "total_success": sesi_ids.len(),
                "total_failed": 0,
            }),
        ),
        Err(e) => http::json(
            400,
            json!({
                "success": false,
                "success_ids": [],
                "errors": [{"error": e}],
                "total_success": 0,
                "total_failed": sesi_ids.len(),
            }),
        ),
    }
}

pub async fn tambah_waktu_sesi(
    State(state): St,
    kasir: Kasir,
    Path(sesi_id): Path<i64>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    let selections: Vec<(i64, i64)> = v
        .get("selections")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|s| Some((angka(s, "paket_id")?, angka(s, "qty").unwrap_or(1))))
                .collect()
        })
        .unwrap_or_default();
    if !selections.is_empty() {
        let entries: Vec<(i64, i64, i64)> =
            selections.iter().map(|(p, q)| (sesi_id, *p, *q)).collect();
        return match sesi_service::tambah_waktu_batch(
            &state,
            entries,
            teks(&v, "metode_pembayaran"),
            &kasir.user.username,
            teks(&v, "client_request_id"),
        )
        .await
        {
            Ok(()) => http::json(
                200,
                json!({"success": true, "message": "Waktu berhasil ditambahkan"}),
            ),
            Err(e) => gagal(400, e),
        };
    }
    let paket_id = angka(&v, "paket_id");
    if paket_id.is_none() {
        return gagal(400, "Paket tidak ditemukan".into());
    }
    match sesi_service::tambah_waktu(
        &state,
        sesi_id,
        paket_id,
        angka(&v, "qty").unwrap_or(1),
        teks(&v, "metode_pembayaran"),
        &kasir.user.username,
        teks(&v, "client_request_id"),
    )
    .await
    {
        Ok((menit, hasil)) => http::json(
            200,
            json!({
                "success": true,
                "message": format!("Ditambahkan {menit} menit"),
                "tipe": hasil.get("tipe"),
                "waktu_baru": hasil.get("sisa_menit").cloned()
                    .or_else(|| hasil.get("waktu_tersimpan").cloned()),
            }),
        ),
        Err(e) => gagal(400, e),
    }
}

pub async fn pindah_pc(
    State(state): St,
    kasir: Kasir,
    Path(sesi_id): Path<i64>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let v = http::parse_body(&headers, body).await;
    match sesi_service::pindah_pc(
        &state,
        sesi_id,
        teks(&v, "pc_kode_baru"),
        &kasir.user.username,
    )
    .await
    {
        Ok((lama, baru)) => http::json(
            200,
            json!({
                "success": true,
                "message": format!("Sesi dipindah ke {baru}"),
                "pc_lama": lama,
                "pc_baru": baru,
            }),
        ),
        Err(e) => gagal(400, e),
    }
}
