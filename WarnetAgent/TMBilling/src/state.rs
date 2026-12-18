use crate::api::client::is_emergency_response;
use crate::api::models::{IdentifyResponse, StatusResponse};
use crate::polling::AppEvent;

mod app;
mod logic;
mod login;
mod time;
mod types;

pub use app::TmApp;
pub use logic::{
    admin_hotkey_allowed, close_action, emergency_credentials_match, hides_for_transition,
    hold_fullscreen_modal, hook_should_be_enabled, login_error, modal_fullscreen, power_title,
    remote_action, shape_changed, view_for_status,
};
#[allow(unused_imports)]
pub use login::LoginState;
pub use time::{
    arm_shutdown, human_time, page_count, should_autolock, sync_remaining, tick_remaining,
    tick_shutdown, timer_text,
};
pub use types::{
    Alert, AlertFlags, CloseAction, LoginField, Modal, PowerAction, RemoteAction, Session,
    ShutdownTick, View, ADMIN_MODE, OVERLAY_MODE,
};

fn is_admin_response(status: &str, nama: Option<&str>) -> bool {
    matches!(status, "admin" | "system") || is_emergency_response(status, nama)
}

#[path = "state_impl.rs"]
mod state_impl;
