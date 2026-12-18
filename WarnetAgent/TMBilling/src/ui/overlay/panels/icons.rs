use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::ui::overlay::ToolId;

/// Ikon digambar dari div: font emoji Windows selalu jatuh ke versi berwarna.
pub(super) fn icon(id: ToolId, scale: f32, color: Rgba) -> AnyElement {
    let bar = |w: f32, h: f32| {
        div()
            .w(px(w * scale))
            .h(px(h * scale))
            .rounded(px(1.0))
            .bg(color)
    };
    match id {
        ToolId::Lock => div()
            .flex()
            .flex_col()
            .items_center()
            .child(
                div()
                    .w(px(9.0 * scale))
                    .h(px(6.0 * scale))
                    .border_1()
                    .border_color(color)
                    .rounded_t(px(5.0 * scale)),
            )
            .child(
                div()
                    .mt(px(1.0))
                    .w(px(13.0 * scale))
                    .h(px(8.0 * scale))
                    .rounded(px(2.0))
                    .border_1()
                    .border_color(color),
            )
            .into_any_element(),
        ToolId::Volume => div()
            .flex()
            .flex_row()
            .items_end()
            .gap(px(2.0 * scale))
            .child(bar(2.0, 5.0))
            .child(bar(2.0, 9.0))
            .child(bar(2.0, 13.0))
            .into_any_element(),
        ToolId::Mouse => div()
            .flex()
            .flex_col()
            .items_center()
            .w(px(10.0 * scale))
            .h(px(15.0 * scale))
            .rounded(px(5.0 * scale))
            .border_1()
            .border_color(color)
            .child(div().mt(px(3.0)).w(px(1.0)).h(px(3.0 * scale)).bg(color))
            .into_any_element(),
        ToolId::Keyboard => div()
            .flex()
            .flex_col()
            .justify_center()
            .gap(px(2.0 * scale))
            .w(px(16.0 * scale))
            .h(px(11.0 * scale))
            .px(px(2.0 * scale))
            .rounded(px(2.0))
            .border_1()
            .border_color(color)
            .child(
                div()
                    .flex()
                    .flex_row()
                    .gap(px(2.0 * scale))
                    .child(bar(2.0, 1.0))
                    .child(bar(2.0, 1.0))
                    .child(bar(2.0, 1.0)),
            )
            .child(bar(8.0, 1.0))
            .into_any_element(),
        ToolId::Menu => div()
            .flex()
            .flex_col()
            .justify_center()
            .gap(px(2.5 * scale))
            .w(px(13.0 * scale))
            .h(px(12.0 * scale))
            .child(bar(13.0, 1.5))
            .child(bar(9.0, 1.5))
            .child(bar(13.0, 1.5))
            .into_any_element(),
        ToolId::Paket => div()
            .flex()
            .flex_col()
            .items_center()
            .justify_center()
            .w(px(13.0 * scale))
            .h(px(12.0 * scale))
            .rounded(px(2.0))
            .border_1()
            .border_color(color)
            .child(div().w_full().h(px(1.0)).bg(color))
            .into_any_element(),
    }
}
