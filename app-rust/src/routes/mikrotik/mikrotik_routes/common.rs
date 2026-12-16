use axum::extract::State;
use std::sync::Arc;

use crate::state::AppState;

pub(super) type St = State<Arc<AppState>>;
