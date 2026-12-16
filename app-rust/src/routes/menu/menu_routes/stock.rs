use crate::middleware::auth::{shift_required, Kasir};
use crate::services::menu::menu_service;
use crate::utils::http;
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::{json, Value};

use super::common::{alasan, gagal, St};

pub async fn tambah_stok(
    State(state): St,
    kasir: Kasir,
    Path(id): Path<i64>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if let Err(res) = shift_required(&state, &kasir).await {
        return res;
    }

    let data: Value = http::parse_body(&headers, body).await;
    let jumlah = data.get("jumlah_tambah").or_else(|| data.get("jumlah"));
    if jumlah.map(|v| v.is_null()).unwrap_or(true) || jumlah.and_then(Value::as_str) == Some("") {
        return gagal(400, "Jumlah penambahan stok harus diisi");
    }
    let catatan = data.get("catatan").and_then(Value::as_str);
    match menu_service::tambah_stok(&state, id, jumlah, catatan, &kasir.user.username).await {
        Ok(menu) => http::json(
            200,
            json!({
                "success": true,
                "data": menu.to_json(),
                "message": format!(
                    "Stok '{}' berhasil ditambah sebanyak +{} (Total sekarang: {})!",
                    menu.nama,
                    jumlah.and_then(|v| v.as_i64()).unwrap_or(0),
                    menu.stok
                ),
            }),
        ),
        Err(e) => alasan(e),
    }
}
