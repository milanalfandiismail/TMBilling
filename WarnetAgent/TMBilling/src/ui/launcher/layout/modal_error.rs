use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::c;

/// Modal dialog popup centered untuk error / exception (file not found, empty path, spawn failure, catalog error)
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn modal_error(
    title: &str,
    message: &str,
    on_close: impl Fn(&mut Window, &mut App) + 'static + Clone,
) -> impl IntoElement {
    let title_s = title.to_string();
    let msg_s = message.to_string();
    let cb_backdrop = on_close.clone();
    let cb_btn = on_close.clone();

    div()
        .id("launcher-modal-error-backdrop")
        .absolute()
        .top_0()
        .left_0()
        .size_full()
        .bg(c(0x000000))
        .opacity(0.85)
        .flex()
        .items_center()
        .justify_center()
        .on_click(move |_: &ClickEvent, window: &mut Window, cx: &mut App| {
            cb_backdrop(window, cx);
        })
        .child(
            div()
                .id("launcher-modal-error-card")
                .w(px(460.0))
                .bg(c(0x121212))
                .border_1()
                .border_color(c(0xEF4444))
                .rounded(px(12.0))
                .p(px(24.0))
                .flex()
                .flex_col()
                .items_center()
                .gap(px(16.0))
                .on_click(|_: &ClickEvent, _, _| {})
                .child(
                    div()
                        .w(px(52.0))
                        .h(px(52.0))
                        .rounded(px(26.0))
                        .bg(c(0x2A1212))
                        .border_1()
                        .border_color(c(0xEF4444))
                        .flex()
                        .items_center()
                        .justify_center()
                        .child(
                            div()
                                .text_size(px(24.0))
                                .text_color(c(0xEF4444))
                                .child("⚠️"),
                        ),
                )
                .child(
                    div()
                        .flex()
                        .flex_col()
                        .items_center()
                        .gap(px(6.0))
                        .child(
                            div()
                                .text_size(px(16.0))
                                .font_weight(FontWeight::BOLD)
                                .text_color(c(0xFFFFFF))
                                .child(title_s),
                        )
                        .child(
                            div()
                                .text_size(px(13.0))
                                .text_color(c(0xD4D4D4))
                                .text_align(gpui_kit::TextAlign::Center)
                                .line_height(px(19.0))
                                .child(msg_s),
                        ),
                )
                .child(
                    div()
                        .id("btn-close-error-modal")
                        .cursor_pointer()
                        .mt(px(8.0))
                        .px(px(28.0))
                        .h(px(36.0))
                        .bg(c(0x2A1212))
                        .border_1()
                        .border_color(c(0xEF4444))
                        .rounded(px(6.0))
                        .flex()
                        .items_center()
                        .justify_center()
                        .hover(|s| s.bg(c(0xEF4444)))
                        .on_click(move |_: &ClickEvent, window: &mut Window, cx: &mut App| {
                            cb_btn(window, cx);
                        })
                        .child(
                            div()
                                .text_size(px(13.0))
                                .font_weight(FontWeight::BOLD)
                                .text_color(c(0xFFFFFF))
                                .child("Mengerti / Tutup"),
                        ),
                ),
        )
}
