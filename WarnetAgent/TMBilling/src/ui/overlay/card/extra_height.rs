use crate::platform::window::OverlayGeometry;
use crate::ui::overlay::panels;

use super::launcher_bar::{LAUNCHER_BAR_GAP, LAUNCHER_BAR_H};

/// Extra height the tab panel and launcher card add below the card body; the window is resized to match.
pub fn extra_height(tab: usize, geom: OverlayGeometry, member: bool) -> f32 {
    let scale = geom.width / 380.0;
    let sesi = if tab == 0 {
        panels::sesi_extra(member)
    } else {
        0.0
    };
    let launcher_extra = (LAUNCHER_BAR_H + LAUNCHER_BAR_GAP) * scale;
    launcher_extra
        + sesi * scale
        + match tab {
            1 => (panels::TOOLS_H - 30.0) * scale,
            2 => (panels::QRIS_H - 30.0 - 14.0) * scale + 14.0,
            _ => 0.0,
        }
}
