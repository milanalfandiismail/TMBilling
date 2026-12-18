use gpui_kit::*;
use tmbilling_core::api::models::GameItem;

#[path = "app/boot.rs"]
mod boot;
#[path = "app/filter.rs"]
mod filter;
#[path = "app/grid.rs"]
mod grid;
#[path = "app/input.rs"]
mod input;
#[path = "app/launch.rs"]
mod launch;
#[path = "app/render.rs"]
mod render;
#[path = "app/view.rs"]
mod view;

enum LauncherModal {
    Launching { name: String, tick: usize },
    Error { title: String, message: String },
}

pub(crate) struct LauncherApp {
    games: Vec<GameItem>,
    search_query: String,
    active_tab: usize, // 0 = Semua, 1 = Game, 2 = Aplikasi
    pc_kode: String,
    time_countdown: String,
    remaining_secs: i64,
    is_admin: bool,
    search_focused: bool,
    caret_on: bool,
    focus_handle: FocusHandle,
    active_modal: Option<LauncherModal>,
    modal_epoch: u64,
}
