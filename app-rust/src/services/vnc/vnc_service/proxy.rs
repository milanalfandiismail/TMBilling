use std::sync::{Arc, Mutex, OnceLock};

use axum::routing::get;
use axum::Router;
use base64::Engine;

use super::registry::{Proxy, LISTEN_PORT, VNC_PORT};
use super::ws::ws_handler;

pub fn token_baru() -> String {
    use rand::RngCore;
    let mut buf = [0u8; 24];
    rand::rng().fill_bytes(&mut buf);
    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(buf)
}

pub fn is_port_open(host: &str, port: u16) -> bool {
    let addr = format!("{host}:{port}");
    std::net::TcpStream::connect_timeout(
        &match addr.parse() {
            Ok(a) => a,
            Err(_) => return false,
        },
        std::time::Duration::from_millis(400),
    )
    .is_ok()
}

pub async fn is_port_open_async(host: &str, port: u16) -> bool {
    let Ok(addr) = format!("{host}:{port}").parse::<std::net::SocketAddr>() else {
        return false;
    };
    tokio::time::timeout(
        std::time::Duration::from_millis(400),
        tokio::net::TcpStream::connect(addr),
    )
    .await
    .is_ok_and(|r| r.is_ok())
}

/// Daftarkan proxy untuk PC: token baru + listener 8081 (sekali).
pub fn start_proxy(
    st: &Arc<crate::state::AppState>,
    pc_id: i64,
    host: &str,
) -> Result<Proxy, String> {
    if let Some(p) = st.vnc.get(pc_id) {
        if p.client_ip == host {
            return Ok(p);
        }
        st.vnc.hapus_token(&p.token);
    }
    let token = token_baru();
    st.vnc.daftar_token(&token, host, VNC_PORT);
    let proxy = Proxy {
        port: LISTEN_PORT,
        token: token.clone(),
        client_ip: host.to_string(),
    };
    st.vnc
        .proxies
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .insert(pc_id, proxy.clone());
    ensure_listener(st.clone());
    Ok(proxy)
}

pub fn stop_proxy(st: &Arc<crate::state::AppState>, pc_id: i64) {
    if let Some(p) = st
        .vnc
        .proxies
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .remove(&pc_id)
    {
        st.vnc.hapus_token(&p.token);
    }
    st.vnc.reset(pc_id);
}

static SERVER_TOKEN: OnceLock<String> = OnceLock::new();

/// Token acak server lokal (127.0.0.1:5900) yang dipakai route /vnc/start.
pub fn start_server_proxy(st: &Arc<crate::state::AppState>) -> Proxy {
    let token = SERVER_TOKEN.get_or_init(token_baru).clone();
    st.vnc.daftar_token(&token, "127.0.0.1", VNC_PORT);
    ensure_listener(st.clone());
    Proxy {
        port: LISTEN_PORT,
        token,
        client_ip: "127.0.0.1".to_string(),
    }
}

/// Reaper: matikan proxy milik PC yang tidak online.
pub fn reap(st: &Arc<crate::state::AppState>) {
    for pc_id in st.vnc.ids() {
        if !st.online.is_online(pc_id) {
            stop_proxy(st, pc_id);
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum ListenerState {
    Idle,
    Starting,
    Active,
}

static LISTENER: Mutex<ListenerState> = Mutex::new(ListenerState::Idle);

/// Listener WebSocket tunggal; token di query string memilih target TCP.
pub fn ensure_listener(st: Arc<crate::state::AppState>) {
    {
        let mut state = LISTENER.lock().unwrap_or_else(|e| e.into_inner());
        if *state != ListenerState::Idle {
            return;
        }
        *state = ListenerState::Starting;
    }
    tokio::spawn(async move {
        let app = Router::new()
            .route("/", get(ws_handler))
            .route("/ws/vnc", get(ws_handler))
            .with_state(st);
        let addr = std::net::SocketAddr::from(([0, 0, 0, 0], LISTEN_PORT));
        match tokio::net::TcpListener::bind(addr).await {
            Ok(lis) => {
                *LISTENER.lock().unwrap_or_else(|e| e.into_inner()) = ListenerState::Active;
                tracing::info!("proxy VNC mendengarkan 0.0.0.0:{}", LISTEN_PORT);
                if let Err(e) = axum::serve(lis, app).await {
                    tracing::warn!("proxy VNC berhenti: {e}");
                }
            }
            Err(e) => tracing::warn!("proxy VNC gagal bind :{}: {e}", LISTEN_PORT),
        }
        *LISTENER.lock().unwrap_or_else(|e| e.into_inner()) = ListenerState::Idle;
    });
}
