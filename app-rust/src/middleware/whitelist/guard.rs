use super::helpers::{
    client_ip, exempt, header_token, in_scope, redirect, same_token, session_of, wants_json,
};
use crate::middleware::auth::{self, SessionData, SESSION_TTL_SECONDS};
use crate::repositories::user as user_repo;
use crate::services::settings::ip_whitelist;
use crate::state::AppState;
use axum::extract::{ConnectInfo, Request, State};
use axum::http::{header, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use serde_json::json;
use std::net::SocketAddr;
use std::sync::Arc;

pub async fn guard(State(state): State<Arc<AppState>>, mut req: Request, next: Next) -> Response {
    let path = req.uri().path().to_string();
    if !in_scope(&path) || exempt(&path) {
        return next.run(req).await;
    }

    let headers = req.headers().clone();
    let peer = req
        .extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .map(|c| c.0);
    let ip = client_ip(&headers, peer);

    if ip_whitelist::is_enabled(&state).await {
        let current = ip_whitelist::token(&state).await;
        if let Some(url_token) = header_token(&headers) {
            if same_token(&url_token, &current) {
                match session_of(&state, &headers) {
                    // Token hanya boleh membuat sesi anonim ber-flag ipwh.
                    // Sesi yang sudah login tidak boleh dinaikkan haknya: kalau
                    // token bocor, penyerang tetap tidak bisa memakainya di sesi
                    // kasir/admin yang sedang aktif.
                    Some(s) if s.uid > 0 => {
                        crate::utils::logger::audit(
                            &s.uname,
                            "IP_WHITELIST_TOKEN_DITOLAK",
                            &format!(
                                "Token whitelist diabaikan untuk sesi {} ({}) dari IP {ip}",
                                s.uname, s.role
                            ),
                            None,
                            &ip,
                            "",
                        );
                    }
                    Some(mut s) => {
                        s.ipwh = true;
                        s.ipwhv = ip_whitelist::token_version(&state).await;
                        return redirect(
                            &path,
                            &[
                                auth::session_cookie(&state.cfg, &s),
                                auth::ip_wh_cookie(&state.cfg, s.ipwhv),
                            ],
                        );
                    }
                    None => {
                        let session = SessionData {
                            uid: 0,
                            uname: String::new(),
                            role: String::new(),
                            nama: None,
                            exp: chrono::Utc::now().timestamp() + SESSION_TTL_SECONDS,
                            ipwh: true,
                            ipwhv: ip_whitelist::token_version(&state).await,
                        };
                        return redirect(
                            &path,
                            &[
                                auth::session_cookie(&state.cfg, &session),
                                auth::ip_wh_cookie(&state.cfg, session.ipwhv),
                            ],
                        );
                    }
                }
            }
        }
    }

    if !ip_whitelist::is_enabled(&state).await {
        return next.run(req).await;
    }

    let session = session_of(&state, &headers);
    if let Some(s) = &session {
        if !auth::is_revoked(&state, s) {
            if s.role == "admin" {
                if let Ok(Some(user)) = user_repo::get_by_id(&state.pool, s.uid).await {
                    if user.active() && user.role() == "admin" {
                        req.extensions_mut().insert(user);
                        return next.run(req).await;
                    }
                }
            }
            let token_valid = ip_whitelist::is_session_token_valid(
                s.ipwh,
                s.ipwhv,
                ip_whitelist::token_version(&state).await,
            ) && crate::utils::http::cookie(&headers, auth::IPWH_COOKIE)
                .is_some_and(|raw| auth::ip_wh_valid(&state.cfg, &raw, s.ipwhv));
            if token_valid {
                return next.run(req).await;
            }
        }
    }

    if ip_whitelist::is_allowed(&state, &ip).await {
        return next.run(req).await;
    }

    let logged_in = session.as_ref().is_some_and(|s| s.uid > 0);
    let mut cookies = Vec::new();
    if logged_in {
        let username = session
            .as_ref()
            .map(|s| s.uname.clone())
            .unwrap_or_else(|| "anonymous".into());
        let role = session.as_ref().map(|s| s.role.clone()).unwrap_or_default();
        crate::utils::logger::audit(
            &username,
            "IP_WHITELIST_SESSION_DESTROY",
            &format!("Session user {username} ({role}) dari IP {ip} dihancurkan karena IP dihapus dari whitelist"),
            None,
            &ip,
            "",
        );
        cookies.push(auth::clear_session_cookie(&state.cfg));
    }
    crate::utils::logger::audit(
        "anonymous",
        "IP_WHITELIST_BLOCK",
        &format!(
            "IP {ip} diblokir mengakses {path} (method: {})",
            req.method()
        ),
        None,
        &ip,
        "",
    );

    if wants_json(&path, &headers) {
        let mut res = (
            StatusCode::FORBIDDEN,
            axum::Json(json!({"error": "forbidden", "ip": ip})),
        )
            .into_response();
        for cookie in cookies {
            if let Ok(value) = cookie.parse() {
                res.headers_mut().append(header::SET_COOKIE, value);
            }
        }
        res
    } else {
        redirect("/kasir/login", &cookies)
    }
}
