use super::helpers::{client_ip, header_token, same_token};
use axum::http::HeaderMap;
use std::net::SocketAddr;

#[test]
fn header_proxy_hanya_dari_loopback() {
    let mut headers = HeaderMap::new();
    headers.insert("cf-connecting-ip", "1.2.3.4".parse().unwrap());
    let loopback = Some(SocketAddr::from(([127, 0, 0, 1], 5000)));
    let lan = Some(SocketAddr::from(([192, 168, 1, 5], 5000)));
    assert_eq!(client_ip(&headers, loopback), "1.2.3.4");
    assert_eq!(client_ip(&headers, lan), "192.168.1.5");
}

#[test]
fn token_header_dibaca_dan_dibandingkan_konstan() {
    let mut headers = HeaderMap::new();
    headers.insert("x-whitelist-token", "rahasia".parse().unwrap());
    assert_eq!(header_token(&headers), Some("rahasia".into()));
    headers.insert("x-whitelist-token", "".parse().unwrap());
    assert_eq!(header_token(&headers), None);
    assert!(same_token("rahasia", "rahasia"));
    assert!(!same_token("rahasia", "rahasib"));
    assert!(!same_token("", ""));
}
