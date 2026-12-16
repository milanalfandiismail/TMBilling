use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::overlay::OverlayActions;

use super::badge::badge_chip;
use super::metrics::Metrics;

pub(super) fn card_header(
    app: &TmApp,
    m: &Metrics,
    compact: bool,
    scale: f32,
    actions: &OverlayActions,
) -> impl IntoElement {
    let min_click = actions.minimize.clone();
    let open = actions.open.clone();
    let name = app
        .session
        .as_ref()
        .map(|s| s.nama.clone())
        .unwrap_or_default();
    let pc = app
        .session
        .as_ref()
        .map(|s| s.pc_kode.clone())
        .unwrap_or_default();
    let badge = badge_chip(app, compact, scale);

    div()
        .flex()
        .flex_row()
        .items_center()
        .h(px(m.header_h))
        .child(
            div()
                .id("ov-member")
                .flex()
                .flex_row()
                .items_center()
                .cursor_pointer()
                .on_click(move |_: &ClickEvent, w: &mut Window, cx: &mut App| {
                    open(crate::state::Modal::Member, w, cx)
                })
                .child(badge)
                .child(
                    div()
                        .ml(px(if compact { 8.0 } else { 12.0 * scale }))
                        .text_size(px(m.name_font))
                        .text_color(TM.text)
                        .child(name),
                )
                .child(if pc.is_empty() {
                    div().into_any_element()
                } else {
                    div()
                        .ml(px(if compact { 6.0 } else { 8.0 * scale }))
                        .px(px(if compact { 4.0 } else { 6.0 * scale }))
                        .h(px(if compact { 15.0 } else { 18.0 * scale }))
                        .flex()
                        .items_center()
                        .rounded(px(3.0))
                        .bg(TM.hover)
                        .text_size(px((m.name_font - 2.0).max(9.0)))
                        .text_color(TM.dim)
                        .child(pc)
                        .into_any_element()
                }),
        )
        .child(div().flex_1())
        .child(
            div()
                .id("ov-min")
                .flex()
                .items_center()
                .justify_center()
                .w(px(m.min_w))
                .h(px(m.min_h))
                .rounded(px(6.0 * scale))
                .border_1()
                .border_color(TM.border_strong)
                .cursor_pointer()
                .on_click(move |_, window, cx| min_click(window, cx))
                .child(div().w(px(12.0 * scale)).h(px(2.0)).bg(TM.muted)),
        )
}
