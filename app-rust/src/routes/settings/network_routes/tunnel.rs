use crate::middleware::auth::{admin_only, Kasir};
use crate::services::settings::settings_service as settings;
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::{json, Value};
use std::sync::Arc;

pub async fn set_app_public_url(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = http::parse_json(&body);
    let url = data
        .get("url")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if let Err(e) = settings::set(&st, "app_public_url", &url).await {
        return http::json(500, json!({"error": e.to_string()}));
    }
    http::json(200, json!({"success": true, "url": url}))
}

fn cloudflared_exe(st: &AppState) -> std::path::PathBuf {
    st.cfg.root.join("bin").join("cloudflared.exe")
}

pub async fn tunnel_status(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let running = {
        let mut guard = st.cloudflared.lock().unwrap_or_else(|e| e.into_inner());
        match guard.as_mut() {
            Some(child) => match child.try_wait() {
                Ok(Some(_)) => {
                    *guard = None;
                    false
                }
                Ok(None) => true,
                Err(_) => false,
            },
            None => false,
        }
    };
    let token = settings::get(&st, "cloudflare_tunnel_token")
        .await
        .unwrap_or_default();
    http::json(
        200,
        json!({
            "success": true,
            "status": {"running": running, "configured": !token.is_empty(), "binary": cloudflared_exe(&st).is_file()},
        }),
    )
}

pub async fn save_tunnel_token(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = http::parse_json(&body);
    let token = data
        .get("token")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if let Err(e) = settings::set(&st, "cloudflare_tunnel_token", &token).await {
        return http::json(500, json!({"success": false, "error": e.to_string()}));
    }
    crate::utils::logger::rec(
        "admin",
        "CLOUDFLARE_TOKEN",
        "Token Cloudflare Tunnel diperbarui",
    );
    http::json(
        200,
        json!({"success": true, "message": "Token Cloudflare Tunnel berhasil disimpan"}),
    )
}

pub async fn toggle_tunnel(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = http::parse_json(&body);
    let enable = data.get("enable").and_then(|v| v.as_bool()).unwrap_or(true);
    let exe = cloudflared_exe(&st);
    if enable {
        let token = settings::get(&st, "cloudflare_tunnel_token")
            .await
            .unwrap_or_default();
        if token.is_empty() {
            return http::json(
                400,
                json!({"success": false, "error": "Token Cloudflare Tunnel belum diisi"}),
            );
        }
        if !exe.is_file() {
            return http::json(
                400,
                json!({"success": false, "error": "Biner cloudflared.exe tidak ditemukan di folder bin"}),
            );
        }
        {
            let mut guard = st.cloudflared.lock().unwrap_or_else(|e| e.into_inner());
            if let Some(child) = guard.as_mut() {
                match child.try_wait() {
                    Ok(None) => {
                        return http::json(
                            200,
                            json!({"success": true, "message": "Tunnel sudah berjalan", "running": true}),
                        );
                    }
                    _ => {
                        *guard = None;
                    }
                }
            }
        }
        let exe_c = exe.clone();
        let token_c = token.clone();
        let cur_dir = exe
            .parent()
            .map(|p| p.to_path_buf())
            .unwrap_or_else(|| st.cfg.root.clone());
        let spawn_res = tokio::task::spawn_blocking(move || {
            std::process::Command::new(&exe_c)
                .args(["tunnel", "--no-autoupdate", "run", "--token", &token_c])
                .current_dir(cur_dir)
                .spawn()
        })
        .await;

        match spawn_res {
            Ok(Ok(child)) => {
                let mut guard = st.cloudflared.lock().unwrap_or_else(|e| e.into_inner());
                *guard = Some(child);
                http::json(
                    200,
                    json!({"success": true, "message": "Tunnel dijalankan", "running": true}),
                )
            }
            Ok(Err(e)) => http::json(400, json!({"success": false, "error": e.to_string()})),
            Err(e) => http::json(500, json!({"success": false, "error": e.to_string()})),
        }
    } else {
        let mut guard = st.cloudflared.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(mut child) = guard.take() {
            let _ = child.kill();
        }
        http::json(
            200,
            json!({"success": true, "message": "Tunnel dihentikan", "running": false}),
        )
    }
}

pub fn _unused(_: Value) {}
