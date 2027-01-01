use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::c;

/// Bottom Footer Dock (Height: 44px)
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn footer(pc_code: &str) -> impl IntoElement {
    div()
        .h(px(44.0))
        .w_full()
        .bg(c(0x0A0A0A))
        .border_t_1()
        .border_color(c(0x1C1C1C))
        .px(px(32.0))
        .flex()
        .flex_row()
        .items_center()
        .justify_between()
        .child(
            div()
                .text_size(px(11.5))
                .text_color(c(0x737373))
                .child("TMBilling v2.0"),
        )
        .child(
            div()
                .text_size(px(11.5))
                .font_weight(FontWeight::BOLD)
                .text_color(c(0x737373))
                .child(pc_code.to_string()),
        )
}
