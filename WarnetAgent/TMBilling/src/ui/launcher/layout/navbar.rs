use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::c;

/// Top Navbar (Height: 68px) sesuai SPECIFICATION.md
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn navbar(
    search_query: &str,
    time_countdown: &str,
    is_search_focused: bool,
    caret_on: bool,
    on_search_click: impl Fn(&mut Window, &mut App) + 'static + Clone,
    on_close: Option<crate::ui::overlay::ActFn>,
) -> impl IntoElement {
    let query_str = search_query.to_string();

    div()
        .h(px(68.0))
        .w_full()
        .bg(c(0x0A0A0A))
        .border_b_1()
        .border_color(c(0x1C1C1C))
        .px(px(32.0))
        .flex()
        .flex_row()
        .items_center()
        .justify_between()
        // Kiri: Brand & Logo (tanpa teks TM LAUNCHER sesuai permintaan user)
        .child(
            div().flex().flex_row().items_center().gap(px(12.0)).child(
                div()
                    .w(px(32.0))
                    .h(px(32.0))
                    .bg(c(0x34D399))
                    .rounded(px(6.0))
                    .flex()
                    .items_center()
                    .justify_center()
                    .child(
                        div()
                            .text_size(px(14.0))
                            .font_weight(FontWeight::BOLD)
                            .text_color(c(0x050505))
                            .child("TM"),
                    ),
            ),
        )
        // Tengah: Search Bar
        .child({
            let on_click = on_search_click.clone();
            div()
                .id("launcher-search-box")
                .cursor_pointer()
                .w(px(460.0))
                .h(px(38.0))
                .bg(c(0x0C0C0C))
                .border_1()
                .border_color(if is_search_focused {
                    c(0x34D399)
                } else {
                    c(0x1C1C1C)
                })
                .rounded(px(6.0))
                .px(px(12.0))
                .flex()
                .flex_row()
                .items_center()
                .gap(px(8.0))
                .on_click(move |_, window, cx| on_click(window, cx))
                .child(
                    div()
                        .text_size(px(13.0))
                        .text_color(if is_search_focused {
                            c(0x34D399)
                        } else {
                            c(0x737373)
                        })
                        .child("🔍"),
                )
                .child(
                    div()
                        .flex()
                        .flex_row()
                        .items_center()
                        .gap(px(2.0))
                        .child(
                            div()
                                .text_size(px(12.0))
                                .text_color(if query_str.is_empty() {
                                    c(0x737373)
                                } else {
                                    c(0xE5E5E5)
                                })
                                .child(if query_str.is_empty() {
                                    if is_search_focused {
                                        "".to_string()
                                    } else {
                                        "Cari game atau aplikasi (1 - Z)...".to_string()
                                    }
                                } else {
                                    query_str
                                }),
                        )
                        .when(is_search_focused, |this| {
                            this.child(div().w(px(1.5)).h(px(14.0)).bg(if caret_on {
                                c(0x34D399)
                            } else {
                                c(0x00000000)
                            }))
                        }),
                )
        })
        // Kanan: Countdown Sesi + Tombol ✕ (jika modal)
        .child(
            div()
                .flex()
                .flex_row()
                .items_center()
                .gap(px(12.0))
                .child(
                    div()
                        .h(px(34.0))
                        .bg(c(0x0C0C0C))
                        .border_1()
                        .border_color(c(0x1C1C1C))
                        .rounded(px(6.0))
                        .px(px(14.0))
                        .flex()
                        .flex_row()
                        .items_center()
                        .gap(px(8.0))
                        .child(div().w(px(7.0)).h(px(7.0)).rounded_full().bg(c(0x34D399)))
                        .child(
                            div()
                                .text_size(px(13.0))
                                .font_weight(FontWeight::BOLD)
                                .text_color(c(0xE5E5E5))
                                .child(time_countdown.to_string()),
                        ),
                )
                .when_some(on_close, |this, cb| {
                    this.child(
                        div()
                            .id("launcher-close-btn")
                            .cursor_pointer()
                            .flex_shrink_0()
                            .w(px(36.0))
                            .h(px(32.0))
                            .bg(c(0x1C1C1C))
                            .border_1()
                            .border_color(c(0x27272A))
                            .hover(|s| s.bg(c(0xDC2626)).border_color(c(0xEF4444)))
                            .rounded(px(6.0))
                            .flex()
                            .items_center()
                            .justify_center()
                            .on_click(move |_: &ClickEvent, window, cx| cb(window, cx))
                            .child(
                                div()
                                    .text_size(px(14.0))
                                    .font_weight(FontWeight::BOLD)
                                    .text_color(c(0xFFFFFF))
                                    .child("✕"),
                            ),
                    )
                }),
        )
}
