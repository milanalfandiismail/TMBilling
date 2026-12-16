use axum::body::Bytes;
use axum::extract::State;
use axum::response::Response;
use serde_json::json;

use crate::middleware::auth::{self, Kasir};
use crate::services::mikrotik::mikrotik_service::Client;
use crate::utils::{http, validators};

use super::common::St;

pub async fn test(State(state): St, kasir: Kasir, body: Bytes) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let _ = state;
    let data = http::parse_json(&body);
    let host = data.get("host").and_then(|v| v.as_str()).unwrap_or("");
    let username = data.get("username").and_then(|v| v.as_str()).unwrap_or("");
    if host.is_empty() || username.is_empty() {
        return http::json(400, json!({"error": "Host dan Username wajib diisi"}));
    }
    let port = match validators::int_range(
        data.get("port").unwrap_or(&json!(8728)),
        1,
        65535,
        "Port MikroTik",
    ) {
        Ok(v) => v as u16,
        Err(e) => return http::json(400, json!({"error": e})),
    };
    let password = data.get("password").and_then(|v| v.as_str()).unwrap_or("");
    let mut client = Client::new(host, username, password, port);
    let (ok, msg) = client.test_connection();
    let _ = kasir;
    if ok {
        http::json(200, json!({"success": true, "message": msg}))
    } else {
        http::json(400, json!({"error": msg}))
    }
}
