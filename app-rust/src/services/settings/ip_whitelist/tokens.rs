use super::{ENABLED_KEY, TOKEN_KEY, TOKEN_VERSION_KEY, WHITELIST_KEY};
use crate::services::settings::settings_service;
use crate::state::AppState;
use rand::Rng;
use serde_json::json;
use std::net::UdpSocket;

pub async fn token(st: &AppState) -> String {
    settings_service::get_or(st, TOKEN_KEY, "").await
}

pub async fn token_version(st: &AppState) -> u32 {
    settings_service::get_or(st, TOKEN_VERSION_KEY, "1")
        .await
        .parse()
        .unwrap_or(1)
}

pub async fn token_masked(st: &AppState) -> String {
    let token = token(st).await;
    if token.len() > 8 {
        format!("{}...{}", &token[..4], &token[token.len() - 4..])
    } else {
        token
    }
}

pub async fn regenerate_token(st: &AppState) -> anyhow::Result<(String, u32)> {
    let new_token: String = rand::rng()
        .sample_iter(rand::distr::Alphanumeric)
        .take(43)
        .map(char::from)
        .collect();
    let version = token_version(st).await + 1;
    settings_service::set(st, TOKEN_KEY, &new_token).await?;
    settings_service::set(st, TOKEN_VERSION_KEY, &version.to_string()).await?;
    Ok((new_token, version))
}

async fn lan_ip() -> String {
    let probe = || -> Option<String> {
        let socket = UdpSocket::bind("0.0.0.0:0").ok()?;
        socket.connect("10.255.255.255:1").ok()?;
        let addr = socket.local_addr().ok()?;
        Some(addr.ip().to_string())
    };
    match probe() {
        Some(ip) if !ip.starts_with("127.") => ip,
        _ => "127.0.0.1".to_string(),
    }
}

/// Seed first-run: aktifkan whitelist dan daftarkan localhost + IP LAN server.
pub async fn seed_defaults(st: &AppState) -> anyhow::Result<()> {
    if settings_service::get(st, ENABLED_KEY).await.is_none() {
        settings_service::set(st, ENABLED_KEY, "true").await?;
    }
    if settings_service::get(st, WHITELIST_KEY).await.is_none() {
        let lan = lan_ip().await;
        let now = crate::utils::time::now_utc().to_rfc3339();
        let mut list = vec![json!({"ip": "127.0.0.1", "added_at": now, "label": "localhost"})];
        if lan != "127.0.0.1" {
            list.push(json!({"ip": lan, "added_at": now, "label": "server"}));
        }
        settings_service::set(st, WHITELIST_KEY, &serde_json::to_string(&list)?).await?;
    }
    Ok(())
}
