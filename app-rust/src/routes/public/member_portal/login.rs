//! Handler login, logout, dan status sesi portal member.

use std::sync::Arc;

use axum::extract::State;
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;

use crate::models::user::verify_password;
use crate::state::AppState;
use crate::utils::http;

use super::token::{ip_of, sesi, token};

pub async fn login(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    body: axum::body::Bytes,
) -> Response {
    let data = http::parse_json(&body);
    let username = data
        .get("username")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_lowercase();
    let password = data.get("password").and_then(|v| v.as_str()).unwrap_or("");
    let ip = ip_of(&headers);
    if crate::services::auth::login_throttle::check(&ip, &username) {
        return http::err(
            429,
            "Terlalu banyak percobaan login. Coba lagi dalam 5 menit.",
        );
    }
    let member = match crate::repositories::member::find_by_username(&st.pool, &username).await {
        Ok(Some(m)) => m,
        _ => {
            crate::services::auth::login_throttle::fail(&ip, &username);
            return http::err(401, "Username atau password salah");
        }
    };
    if !member.aktif {
        return http::err(403, "Akun member Anda dinonaktifkan oleh kasir");
    }
    if !verify_password(&member.password_hash, password) {
        crate::services::auth::login_throttle::fail(&ip, &username);
        return http::err(401, "Username atau password salah");
    }
    if let (Some(raw), Some(now)) = (
        member
            .kadaluarsa_pada
            .as_deref()
            .and_then(crate::utils::time::parse_dt),
        Some(crate::utils::time::now_db()),
    ) {
        if now > raw {
            return http::err(403, "Masa aktif member sudah kadaluarsa");
        }
    }
    crate::services::auth::login_throttle::ok(&ip, &username);
    let nilai = token(&st, member.id);
    http::json_with_cookies(
        200,
        json!({"success": true, "message": format!("Selamat datang, {}", member.username), "redirect": "/member/dashboard"}),
        &[format!(
            "tm_member={nilai}; Path=/; Max-Age=86400; HttpOnly; SameSite=Strict{}",
            if st.cfg.cookie_secure { "; Secure" } else { "" }
        )],
    )
}

pub async fn logout(State(st): State<Arc<AppState>>) -> Response {
    let secure = if st.cfg.cookie_secure { "; Secure" } else { "" };
    http::json_with_cookies(
        200,
        json!({"success": true, "message": "Logout berhasil", "redirect": "/member/login"}),
        &[format!(
            "tm_member=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict{secure}"
        )],
    )
}

pub async fn status(State(st): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let Some(id) = sesi(&st, &headers) else {
        return http::json(200, json!({"logged_in": false}));
    };
    match crate::repositories::member::get_by_id(&st.pool, id).await {
        Ok(Some(m)) => http::json(
            200,
            json!({"logged_in": true, "username": m.username, "nama_lengkap": m.nama_lengkap}),
        ),
        _ => http::json(200, json!({"logged_in": false})),
    }
}
