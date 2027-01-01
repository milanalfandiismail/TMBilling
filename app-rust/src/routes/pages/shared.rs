use axum::http::HeaderMap;
use axum::response::{Html, IntoResponse, Response};
use serde_json::{json, Value};

use crate::services::settings::settings_service as set;
use crate::state::AppState;
use crate::templates;

pub(crate) async fn dasar(st: &AppState) -> Value {
    let ambil = |kunci: &'static str, bawaan: &'static str| set::get_or(st, kunci, bawaan);
    let tz_name = set::active_timezone(st).await;
    let warnet_address = ambil("warnet_address", "").await;
    let warnet_gmaps = ambil("warnet_gmaps", "").await;
    let gmaps_info = crate::utils::helpers::parse_google_maps_info(&warnet_gmaps, &warnet_address);
    json!({
        "warnet_title": ambil("warnet_title", "TMBilling").await,
        "warnet_address": warnet_address,
        "warnet_rules": ambil("warnet_announcement", "").await,
        "footer_label": ambil("warnet_title", "TMBilling").await,
        "gmaps_info": gmaps_info,
        "page_title": "TMBilling",
        "version": st.cfg.version,
        "year": chrono::Local::now().format("%Y").to_string(),
        "v_cache": crate::assets::cache_version(),
        "user_timezone": tz_name,
        "timezone_label": crate::utils::time::tz_label(&tz_name),
    })
}

fn gagal_page(pesan: &str) -> Response {
    (
        axum::http::StatusCode::INTERNAL_SERVER_ERROR,
        Html(pesan.to_string()),
    )
        .into_response()
}

pub(crate) fn halaman(nama: &str, mut ctx: Value, csrf: &str) -> Response {
    let nonce = crate::middleware::security::nonce();
    if let Some(peta) = ctx.as_object_mut() {
        peta.insert("csp_nonce".to_string(), json!(nonce));
    }
    match templates::render_with(nama, minijinja::Value::from_serialize(&ctx), csrf) {
        Ok(html) => {
            let mut res = Html(html).into_response();
            crate::middleware::security::pasang_csp(res.headers_mut(), &nonce);
            res
        }
        Err(e) => gagal_page(&format!("Render gagal: {e}")),
    }
}

/// Halaman HTML yang menerbitkan ulang cookie CSRF bila browser sudah membuangnya.
pub(crate) fn halaman_csrf(nama: &str, ctx: Value, headers: &HeaderMap) -> Response {
    let (token, cookie) = crate::middleware::csrf::ensure_cookie(headers);
    let mut res = halaman(nama, ctx, &token);
    if let Some(v) = cookie.and_then(|c| c.parse().ok()) {
        res.headers_mut().append(axum::http::header::SET_COOKIE, v);
    }
    res
}

pub(super) fn gabung(ctx: &mut Value, tambahan: Value) {
    if let (Some(a), Some(b)) = (ctx.as_object_mut(), tambahan.as_object()) {
        a.extend(b.clone());
    }
}

pub(super) async fn grup_json(st: &AppState) -> Value {
    let baris: Vec<(String, String, String)> = sqlx::query_as(
        "SELECT nama, COALESCE(warna,'#888888'), COALESCE(keterangan,'') FROM grup WHERE aktif = 1 ORDER BY nama",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    Value::Array(
        baris
            .into_iter()
            .map(|(nama, warna, keterangan)| {
                json!({"nama": nama, "warna": warna, "keterangan": keterangan})
            })
            .collect(),
    )
}
