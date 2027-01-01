use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::c;

/// Modal dialog popup centered untuk animasi feedback "Sedang Dijalankan..." (3 detik)
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn modal_launching(
    game_name: &str,
    tick: usize, // 0..=30 (tiap 100ms)
    on_close: impl Fn(&mut Window, &mut App) + 'static + Clone,
) -> impl IntoElement {
    let name = game_name.to_string();
    let cb_close = on_close.clone();

    let inner_w = 392.0_f32;
    let progress_pct = (tick as f32 / 30.0).clamp(0.0, 1.0);
    let bar_w = (inner_w * progress_pct).max(8.0);
    let secs_left = ((30 - tick.min(30)) as f32 / 10.0).ceil() as usize;

    div()
        .id("launcher-modal-launching-backdrop")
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
            cb_close(window, cx);
        })
        .child(
            div()
                .id("launcher-modal-launching-card")
                .w(px(440.0))
                .bg(c(0x111111))
                .border_1()
                .border_color(c(0x34D399))
                .rounded(px(12.0))
                .p(px(24.0))
                .flex()
                .flex_col()
                .items_center()
                .gap(px(14.0))
                .on_click(|_: &ClickEvent, _, _| {})
                .child(
                    div()
                        .w(px(52.0))
                        .h(px(52.0))
                        .rounded(px(26.0))
                        .bg(c(0x064E3B))
                        .border_1()
                        .border_color(c(0x10B981))
                        .flex()
                        .items_center()
                        .justify_center()
                        .child(div().text_size(px(22.0)).child("🚀")),
                )
                .child(
                    div()
                        .flex()
                        .flex_col()
                        .items_center()
                        .gap(px(4.0))
                        .child(
                            div()
                                .text_size(px(16.0))
                                .font_weight(FontWeight::BOLD)
                                .text_color(c(0xFFFFFF))
                                .child("Sedang Membuka Aplikasi..."),
                        )
                        .child(
                            div()
                                .text_size(px(15.0))
                                .font_weight(FontWeight::BOLD)
                                .text_color(c(0x34D399))
                                .child(name),
                        )
                        .child(
                            div()
                                .text_size(px(12.0))
                                .text_color(c(0xA3A3A3))
                                .child("Mempersiapkan program di latar belakang"),
                        ),
                )
                // Progress Bar Container (Animasi 3 detik)
                .child(
                    div()
                        .w_full()
                        .h(px(5.0))
                        .bg(c(0x262626))
                        .rounded(px(3.0))
                        .overflow_hidden()
                        .mt(px(6.0))
                        .child(div().h_full().w(px(bar_w)).bg(c(0x34D399)).rounded(px(3.0))),
                )
                .child(
                    div()
                        .text_size(px(11.0))
                        .text_color(c(0x6B7280))
                        .child(format!("Menutup otomatis dalam {} detik...", secs_left)),
                ),
        )
}
