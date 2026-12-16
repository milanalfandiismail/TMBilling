//! Kontrol VNC kasir: status/start proxy server + orchestration per PC.

#[path = "vnc_routes/client.rs"]
mod client;
#[path = "vnc_routes/server.rs"]
mod server;

pub use client::{client_start, client_status, client_stop};
pub use server::{start, status};
