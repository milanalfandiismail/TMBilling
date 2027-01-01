use std::sync::Arc;

use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::Query;
use axum::response::Response;
use serde::Deserialize;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;

#[derive(Deserialize)]
pub(super) struct TokenQuery {
    token: Option<String>,
}

pub(super) async fn ws_handler(
    axum::extract::State(st): axum::extract::State<Arc<crate::state::AppState>>,
    Query(q): Query<TokenQuery>,
    ws: WebSocketUpgrade,
) -> Response {
    let token = q.token.unwrap_or_default();
    ws.on_upgrade(move |socket| relay(st, socket, token))
}

async fn relay(st: Arc<crate::state::AppState>, mut socket: WebSocket, token: String) {
    let (host, port) = match st.vnc.target(&token) {
        Some(t) => t,
        None => {
            let _ = socket.send(Message::Close(None)).await;
            return;
        }
    };
    let stream = match TcpStream::connect((host.as_str(), port)).await {
        Ok(s) => s,
        Err(_) => {
            let _ = socket.send(Message::Close(None)).await;
            return;
        }
    };
    let (mut rd, mut wr) = stream.into_split();
    let mut buf = vec![0u8; 16384];
    loop {
        tokio::select! {
            _msg = socket.recv() => match _msg {
                Some(Ok(Message::Binary(data))) => {
                    if wr.write_all(data.as_ref()).await.is_err() { break; }
                }
                Some(Ok(Message::Close(_))) | None => break,
                Some(Err(_)) => break,
                _ => {}
            },
            _n = rd.read(&mut buf) => match _n {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    if socket.send(Message::Binary(buf[..n].to_vec().into())).await.is_err() { break; }
                }
            },
        }
    }
}
