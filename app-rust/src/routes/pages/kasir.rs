use std::sync::Arc;

use axum::extract::State;
use axum::response::{IntoResponse, Redirect, Response};
use serde_json::json;

use super::shared::{dasar, gabung, halaman_csrf};
use crate::state::AppState;

fn sesi_kasir(
    st: &AppState,
    headers: &axum::http::HeaderMap,
) -> Option<crate::middleware::auth::SessionData> {
    let raw = crate::utils::http::cookie(headers, "tm_session")?;
    crate::middleware::auth::decode(&st.cfg, &raw)
}

pub async fn kasir_index(
    State(st): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
) -> Response {
    let Some(sesi) = sesi_kasir(&st, &headers) else {
        return Redirect::to("/kasir/login").into_response();
    };
    let mut ctx = dasar(&st).await;
    let tz_label = ctx["timezone_label"].as_str().unwrap_or("WITA").to_string();
    gabung(
        &mut ctx,
        json!({
            "user_timezone_label": tz_label,
            "username": sesi.uname,
            "session": {
                "username": sesi.uname,
                "kasir_role": sesi.role,
                "user_id": sesi.uid,
            },
        }),
    );
    halaman_csrf("kasir/index.html", ctx, &headers)
}
