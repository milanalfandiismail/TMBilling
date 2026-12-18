use gpui_kit::*;

use crate::state;

fn requested_size() -> (f32, f32) {
    let args: Vec<String> = std::env::args().collect();
    if let Some(pos) = args.iter().position(|a| a == "--size") {
        if let Some((w, h)) = args.get(pos + 1).and_then(|s| s.split_once('x')) {
            if let (Ok(w), Ok(h)) = (w.parse(), h.parse()) {
                return (w, h);
            }
        }
    }
    (1920.0, 1080.0)
}

/// Modal yang diminta lewat TM_MODAL, untuk screenshot verifikasi.
pub(super) fn env_modal() -> Option<state::Modal> {
    match std::env::var("TM_MODAL").as_deref() {
        Ok("member") => Some(state::Modal::Member),
        Ok("menu") => Some(state::Modal::Menu),
        Ok("detail") => Some(state::Modal::Detail(0)),
        Ok("qris") => Some(state::Modal::QrisFull),
        Ok("pin") => Some(state::Modal::AfkPin),
        Ok("logout") => Some(state::Modal::Logout),
        Ok("admin") => Some(state::Modal::Admin),
        Ok("power") => Some(state::Modal::Power(state::PowerAction::Restart)),
        Ok("launcher") => Some(state::Modal::Launcher),
        _ => None,
    }
}

pub(super) fn window_options() -> WindowOptions {
    let (w, h) = requested_size();
    WindowOptions {
        window_bounds: Some(WindowBounds::Windowed(Bounds::new(
            point(px(0.), px(0.)),
            size(px(w), px(h)),
        ))),
        titlebar: None,
        ..Default::default()
    }
}

/// Mode uji desktop: tanpa keyboard hook dan tanpa sembunyikan taskbar.
pub fn dev_safe() -> bool {
    std::env::var("TM_DEV_SAFE")
        .map(|v| v == "1")
        .unwrap_or(false)
}
