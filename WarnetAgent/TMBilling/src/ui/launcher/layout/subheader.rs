use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::c;

/// Sub-Header Controls (Height: 34px)
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn subheader(
    active_tab: usize, // 0 = Semua, 1 = Game, 2 = Aplikasi
    item_count: usize,
    resolution_label: &str,
    on_tab_change: impl Fn(usize, &mut Window, &mut App) + 'static + Clone,
) -> impl IntoElement {
    let tab_item = |idx: usize, label: &'static str| {
        let is_active = active_tab == idx;
        let cb = on_tab_change.clone();
        div()
            .id(("filter-tab", idx))
            .cursor_pointer()
            .px(px(16.0))
            .h(px(32.0))
            .flex()
            .items_center()
            .justify_center()
            .bg(if is_active {
                c(0x34D399)
            } else {
                c(0x00000000)
            })
            .rounded(px(4.0))
            .on_click(move |_: &ClickEvent, window: &mut Window, cx: &mut App| {
                cb(idx, window, cx);
            })
            .child(
                div()
                    .text_size(px(12.0))
                    .font_weight(if is_active {
                        FontWeight::BOLD
                    } else {
                        FontWeight::NORMAL
                    })
                    .text_color(if is_active { c(0x050505) } else { c(0xA3A3A3) })
                    .child(label),
            )
    };

    div()
        .h(px(42.0))
        .w_full()
        .px(px(32.0))
        .flex()
        .flex_row()
        .items_center()
        .justify_between()
        // Kiri: Segmented Filter Tipe dengan gap 6px antar tab
        .child(
            div()
                .h(px(34.0))
                .bg(c(0x0C0C0C))
                .border_1()
                .border_color(c(0x1C1C1C))
                .rounded(px(6.0))
                .p(px(2.0))
                .flex()
                .flex_row()
                .items_center()
                .gap(px(6.0))
                .child(tab_item(0, "Semua"))
                .child(tab_item(1, "Game"))
                .child(tab_item(2, "Aplikasi")),
        )
        // Kanan: Counter Info
        .child(
            div()
                .text_size(px(12.0))
                .text_color(c(0x737373))
                .child(format!(
                    "{} Item (1 - Z) • {}",
                    item_count, resolution_label
                )),
        )
}
