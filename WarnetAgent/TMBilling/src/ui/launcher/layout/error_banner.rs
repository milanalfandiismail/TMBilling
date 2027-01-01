use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::c;

/// Alert banner merah jika terjadi error / exception sistem, API, atau file missing
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn error_banner(
    message: &str,
    on_dismiss: impl Fn(&mut Window, &mut App) + 'static + Clone,
) -> impl IntoElement {
    let msg = message.to_string();
    let cb = on_dismiss.clone();
    div()
        .id("launcher-error-banner")
        .w_full()
        .mb(px(14.0))
        .bg(c(0x2A1212))
        .border_1()
        .border_color(c(0xEF4444))
        .rounded(px(6.0))
        .px(px(16.0))
        .py(px(10.0))
        .flex()
        .flex_row()
        .items_center()
        .justify_between()
        .gap(px(12.0))
        .child(
            div()
                .flex()
                .flex_row()
                .items_center()
                .gap(px(10.0))
                .flex_1()
                .child(
                    div()
                        .text_size(px(14.0))
                        .text_color(c(0xEF4444))
                        .child("⚠️"),
                )
                .child(
                    div()
                        .text_size(px(12.0))
                        .text_color(c(0xFCA5A5))
                        .font_weight(FontWeight::MEDIUM)
                        .child(msg),
                ),
        )
        .child(
            div()
                .id("dismiss-error-banner")
                .cursor_pointer()
                .px(px(8.0))
                .py(px(4.0))
                .bg(c(0x3B1818))
                .hover(|s| s.bg(c(0xEF4444)))
                .rounded(px(4.0))
                .on_click(move |_: &ClickEvent, window, cx| cb(window, cx))
                .child(
                    div()
                        .text_size(px(12.0))
                        .font_weight(FontWeight::BOLD)
                        .text_color(c(0xFFFFFF))
                        .child("✕"),
                ),
        )
}
