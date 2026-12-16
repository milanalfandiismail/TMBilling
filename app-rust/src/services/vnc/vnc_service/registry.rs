use std::collections::HashMap;
use std::sync::Mutex;

pub const LISTEN_PORT: u16 = 8081;
pub const VNC_PORT: u16 = 5900;

#[derive(Clone)]
pub struct Proxy {
    pub port: u16,
    pub token: String,
    pub client_ip: String,
}

#[derive(Default)]
pub struct VncRegistry {
    pub(super) proxies: Mutex<HashMap<i64, Proxy>>,
    pub(super) tokens: Mutex<HashMap<String, (String, u16)>>,
    pub(super) ready: Mutex<HashMap<i64, Result<(), String>>>,
}

impl VncRegistry {
    pub fn get(&self, pc_id: i64) -> Option<Proxy> {
        self.proxies
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(&pc_id)
            .cloned()
    }

    pub fn reset(&self, pc_id: i64) {
        self.ready
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(&pc_id);
    }

    pub fn set_ready(&self, pc_id: i64, hasil: Result<(), String>) {
        self.ready
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(pc_id, hasil);
    }

    /// `None` = belum ada kabar, `Some(Ok)` siap, `Some(Err)` gagal di agent.
    pub fn poll(&self, pc_id: i64) -> Option<Result<(), String>> {
        self.ready
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(&pc_id)
            .cloned()
    }

    pub fn ids(&self) -> Vec<i64> {
        self.proxies
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .keys()
            .copied()
            .collect()
    }

    pub(super) fn daftar_token(&self, token: &str, host: &str, port: u16) {
        self.tokens
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(token.to_string(), (host.to_string(), port));
    }

    pub(super) fn hapus_token(&self, token: &str) {
        self.tokens
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(token);
    }

    pub(super) fn target(&self, token: &str) -> Option<(String, u16)> {
        self.tokens
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(token)
            .cloned()
    }
}
