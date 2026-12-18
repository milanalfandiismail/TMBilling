use axum::body::Body;
use axum::extract::ConnectInfo;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::Value;
use std::net::SocketAddr;
use std::sync::Arc;
use tmbilling_server::app::router;
use tmbilling_server::state::AppState;
use tower::ServiceExt;

pub const LOCAL: SocketAddr = SocketAddr::new(
    std::net::IpAddr::V4(std::net::Ipv4Addr::new(127, 0, 0, 1)),
    5000,
);
pub const KUNCI: &str = "kunci-uji-device";

pub struct Reply {
    pub status: StatusCode,
    pub body: String,
    pub headers: axum::http::HeaderMap,
}

impl Reply {
    pub fn json(&self) -> Value {
        serde_json::from_str(&self.body).unwrap_or(Value::Null)
    }
}

pub async fn kirim(
    st: Arc<AppState>,
    method: &str,
    uri: &str,
    data: Option<Value>,
    cookies: &[String],
    csrf: Option<&str>,
) -> Reply {
    let payload = match data {
        Some(v) => serde_json::to_vec(&v).unwrap(),
        None => Vec::new(),
    };
    let mut builder = Request::builder()
        .method(method)
        .uri(uri)
        .header("content-type", "application/json");
    if !cookies.is_empty() {
        builder = builder.header("cookie", cookies.join("; "));
    }
    // CSRF double-submit: header diambil dari cookie sesi bila ada.
    let _ = csrf;
    if let Some(c) = cookies
        .iter()
        .find(|c| c.starts_with("csrf_token="))
        .map(|c| c.trim_start_matches("csrf_token=").to_string())
    {
        builder = builder.header("X-CSRFToken", c);
    }
    let mut req = builder.body(Body::from(payload)).unwrap();
    req.extensions_mut().insert(ConnectInfo(LOCAL));
    let res = router(st).oneshot(req).await.unwrap();
    let status = res.status();
    let headers = res.headers().clone();
    let body = res.into_body().collect().await.unwrap().to_bytes();
    Reply {
        status,
        body: String::from_utf8_lossy(&body).to_string(),
        headers,
    }
}

pub async fn monitor_post(st: Arc<AppState>, kunci: &str, data: Value) -> Reply {
    let req = Request::builder()
        .method("POST")
        .uri("/api/v1/public/monitor/")
        .header("content-type", "application/json")
        .header("x-client-key", kunci)
        .body(Body::from(serde_json::to_vec(&data).unwrap()))
        .unwrap();
    let mut req = req;
    req.extensions_mut().insert(ConnectInfo(LOCAL));
    let res = router(st).oneshot(req).await.unwrap();
    let status = res.status();
    let headers = res.headers().clone();
    let body = res.into_body().collect().await.unwrap().to_bytes();
    Reply {
        status,
        body: String::from_utf8_lossy(&body).to_string(),
        headers,
    }
}

pub fn cookies_of(reply: &Reply) -> Vec<String> {
    reply
        .headers
        .get_all("set-cookie")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .map(|v| v.split(';').next().unwrap_or("").to_string())
        .collect()
}
