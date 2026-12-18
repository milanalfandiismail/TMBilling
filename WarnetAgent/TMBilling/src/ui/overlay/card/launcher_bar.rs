use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::TM;
use crate::ui::overlay::OverlayActions;

/// Extra height the tab panel adds below the card body; the window is resized to match.
/// Tinggi kartu launcher terpisah di bawah overlay (height 48px + margin gap 8px).
pub const LAUNCHER_BAR_H: f32 = 48.0;
pub const LAUNCHER_BAR_GAP: f32 = 8.0;

/// Kartu terpisah khusus Game Launcher yang terletak tepat di bawah kartu utama overlay.
pub(super) fn launcher_card_bar(
    scale: f32,
    radius: f32,
    compact: bool,
    actions: &OverlayActions,
) -> impl IntoElement {
    let open = actions.open_launcher.clone();
    let bar_h = if compact {
        44.0
    } else {
        LAUNCHER_BAR_H * scale
    };
    let bar_gap = if compact {
        6.0
    } else {
        LAUNCHER_BAR_GAP * scale
    };
    let title_font = if compact { 11.0 } else { 12.0 * scale };
    let sub_font = if compact { 9.0 } else { 10.0 * scale };
    let icon_size = if compact { 24.0 } else { 26.0 * scale };
    let grid_w = if compact { 11.0 } else { 12.0 * scale };
    let dot_size = if compact { 4.5 } else { 5.0 * scale };
    let px_pad = if compact { 10.0 } else { 14.0 * scale };

    div()
        .id("ov-game-launcher-card")
        .mt(px(bar_gap))
        .h(px(bar_h))
        .w_full()
        .px(px(px_pad))
        .rounded(px(radius))
        .border_1()
        .border_color(TM.border)
        .bg(TM.card)
        .hover(|s| s.bg(TM.hover).border_color(TM.accent))
        .active(|s| s.bg(TM.hover))
        .cursor_pointer()
        .flex()
        .flex_row()
        .items_center()
        .justify_between()
        .on_mouse_down(MouseButton::Left, move |_, window, cx| {
            open(window, cx);
        })
        .child(
            div()
                .flex()
                .flex_row()
                .items_center()
                .gap(px(if compact { 8.0 } else { 10.0 * scale }))
                .child(
                    div()
                        .w(px(icon_size))
                        .h(px(icon_size))
                        .rounded(px(5.0 * scale))
                        .bg(TM.hover)
                        .flex()
                        .items_center()
                        .justify_center()
                        .child(
                            div()
                                .flex()
                                .flex_row()
                                .flex_wrap()
                                .gap(px(2.0 * scale))
                                .w(px(grid_w))
                                .h(px(grid_w))
                                .child(
                                    div()
                                        .w(px(dot_size))
                                        .h(px(dot_size))
                                        .rounded(px(1.0))
                                        .bg(TM.accent),
                                )
                                .child(
                                    div()
                                        .w(px(dot_size))
                                        .h(px(dot_size))
                                        .rounded(px(1.0))
                                        .bg(TM.accent),
                                )
                                .child(
                                    div()
                                        .w(px(dot_size))
                                        .h(px(dot_size))
                                        .rounded(px(1.0))
                                        .bg(TM.accent),
                                )
                                .child(
                                    div()
                                        .w(px(dot_size))
                                        .h(px(dot_size))
                                        .rounded(px(1.0))
                                        .bg(TM.accent),
                                ),
                        ),
                )
                .child(
                    div()
                        .flex()
                        .flex_col()
                        .gap(px(1.0))
                        .child(
                            div()
                                .text_size(px(title_font))
                                .text_color(TM.text)
                                .font_weight(FontWeight::BOLD)
                                .child("Game Launcher"),
                        )
                        .child(
                            div()
                                .text_size(px(sub_font))
                                .text_color(TM.muted)
                                .child("Buka katalog game & aplikasi"),
                        ),
                ),
        )
        .child(
            div()
                .flex()
                .items_center()
                .justify_center()
                .w(px(if compact { 18.0 } else { 22.0 * scale }))
                .h(px(if compact { 18.0 } else { 22.0 * scale }))
                .text_size(px(if compact { 12.0 } else { 14.0 * scale }))
                .text_color(TM.dim)
                .child("›"),
        )
}
