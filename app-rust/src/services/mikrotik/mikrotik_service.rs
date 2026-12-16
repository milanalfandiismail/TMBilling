//! Klien protokol RouterOS API (socket murni) + sinkronisasi member hotspot.

use std::net::TcpStream;

mod auth;
mod protocol;
mod sync;
mod users;

pub use self::sync::{sync_member, sync_members};

pub struct Client {
    host: String,
    port: u16,
    username: String,
    password: String,
    sock: Option<TcpStream>,
}

impl Client {
    pub fn new(host: &str, username: &str, password: &str, port: u16) -> Self {
        Self {
            host: host.to_string(),
            port,
            username: username.to_string(),
            password: password.to_string(),
            sock: None,
        }
    }
}
