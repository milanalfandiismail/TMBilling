//! Proxy VNC: WebSocket RFB (browser) ↔ TCP 5900 PC client.
//!
//! Menggantikan websockify Python; token acak per PC, listener tunggal port 8081.

#[path = "vnc_service/proxy.rs"]
mod proxy;
#[path = "vnc_service/registry.rs"]
mod registry;
#[path = "vnc_service/ws.rs"]
mod ws;

pub use proxy::{
    ensure_listener, is_port_open, is_port_open_async, reap, start_proxy, start_server_proxy,
    stop_proxy, token_baru,
};
pub use registry::{Proxy, VncRegistry, LISTEN_PORT, VNC_PORT};
