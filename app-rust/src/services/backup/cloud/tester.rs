use super::common::{agent, basic, gdrive_token, webhook_post};
use super::target::Target;
use serde_json::Value;
use std::path::PathBuf;

impl Target {
    fn test(&self) -> bool {
        let agent = agent();
        match self {
            Target::Webhook(url) => webhook_post(
                &agent,
                url,
                "✅ **TMBilling Connection Test**\nDiscord Webhook is successfully connected!",
            ),
            Target::Webdav { url, user, pass } => {
                let base = if url.ends_with('/') {
                    url.clone()
                } else {
                    format!("{url}/")
                };
                let mut req = agent.request("PROPFIND", &base).set("Depth", "0");
                if !user.is_empty() && !pass.is_empty() {
                    req = req.set("Authorization", &basic(user, pass));
                }
                req.call().map(|r| r.status() < 400).unwrap_or(false)
            }
            Target::Gdrive {
                id,
                secret,
                refresh,
                ..
            } => gdrive_token(&agent, id, secret, refresh).is_some(),
            Target::Nas(dir) => dir.is_dir(),
        }
    }
}

/// Tes koneksi satu provider dari payload form (tanpa menyimpan setting).
fn url_tes_aman(raw: &str) -> bool {
    let lower = raw.trim().to_ascii_lowercase();
    let rest = match lower
        .strip_prefix("https://")
        .or_else(|| lower.strip_prefix("http://"))
    {
        Some(r) if !r.is_empty() => r,
        _ => return false,
    };
    let host = rest.split('/').next().unwrap_or("");
    let host = host.rsplit('@').next().unwrap_or(host);
    let host = if host.starts_with('[') {
        host.trim_start_matches('[').split(']').next().unwrap_or("")
    } else {
        host.split(':').next().unwrap_or("")
    };
    if host.is_empty()
        || host == "localhost"
        || host.ends_with(".localhost")
        || host.ends_with(".local")
    {
        return false;
    }
    let port = rest
        .split('/')
        .next()
        .and_then(|h| h.rsplit(':').next())
        .and_then(|p| p.parse::<u16>().ok())
        .unwrap_or(if lower.starts_with("https://") {
            443
        } else {
            80
        });
    let addrs = std::net::ToSocketAddrs::to_socket_addrs(&(host, port));
    let Ok(addrs) = addrs else {
        return false;
    };
    let mut ada = false;
    for addr in addrs {
        ada = true;
        let ip = addr.ip();
        let terlarang = match ip {
            std::net::IpAddr::V4(v4) => {
                v4.is_loopback()
                    || v4.is_private()
                    || v4.is_link_local()
                    || v4.is_unspecified()
                    || v4.is_broadcast()
                    || v4.is_multicast()
                    || v4.octets()[0] == 0
            }
            std::net::IpAddr::V6(v6) => {
                let s = v6.segments();
                v6.is_loopback()
                    || v6.is_unspecified()
                    || v6.is_multicast()
                    || (s[0] & 0xfe00) == 0xfc00
                    || (s[0] & 0xffc0) == 0xfe80
                    || (s[0] & 0xffc0) == 0xfec0
            }
        };
        if terlarang {
            return false;
        }
    }
    ada
}

pub async fn test(kind: &str, data: &Value) -> bool {
    let s = |k: &str| {
        data.get(k)
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string()
    };
    if matches!(kind, "webhook" | "webdav") {
        let raw = if kind == "webhook" {
            s("webhook_url")
        } else {
            s("webdav_url")
        };
        if !url_tes_aman(&raw) {
            return false;
        }
    }
    let target = match kind {
        "webhook" => Target::Webhook(s("webhook_url")),
        "webdav" => Target::Webdav {
            url: s("webdav_url"),
            user: s("webdav_username"),
            pass: s("webdav_password"),
        },
        "gdrive" => Target::Gdrive {
            id: s("client_id"),
            secret: s("client_secret"),
            refresh: s("refresh_token"),
            folder: s("folder_id"),
        },
        "nas" => Target::Nas(PathBuf::from(s("nas_path"))),
        _ => return false,
    };
    tokio::task::spawn_blocking(move || target.test())
        .await
        .unwrap_or(false)
}
