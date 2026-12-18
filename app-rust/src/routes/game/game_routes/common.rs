use crate::state::AppState;
use crate::utils::http;
use axum::extract::State;
use axum::response::Response;
use std::sync::Arc;

pub(super) type St = State<Arc<AppState>>;

pub(super) fn pesan(e: String) -> Response {
    http::err(400, e)
}
