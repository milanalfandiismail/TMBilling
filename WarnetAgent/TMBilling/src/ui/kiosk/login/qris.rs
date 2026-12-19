use gpui_kit::prelude::*;
use gpui_kit::*;

use super::qr::qr_tap;
use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::kiosk::KioskActions;

pub(super) fn qris_block(app: &TmApp, compact: bool, actions: &KioskActions) -> impl IntoElement {
    let caption = 10.0;
    let on_click = actions.qris.clone();
    if compact {
        let tile = div()
            .flex_shrink_0()
            .flex()
            .items_center()
            .justify_center()
            .w(px(96.0))
            .h(px(96.0))
            .rounded(px(2.0))
            .bg(rgb(0xFFFFFF))
            .child(qr_tap(app, 96.0, actions));
        let block = div()
            .flex()
            .flex_shrink_0()
            .flex_row()
            .items_start()
            .child(
                div()
                    .flex()
                    .flex_col()
                    .flex_shrink_0()
                    .w(px(96.0))
                    .child(tile)
                    .child(
                        div()
                            .mt(px(10.0))
                            .w(px(96.0))
                            .text_size(px(caption))
                            .text_color(TM.dim)
                            .line_height(px(13.0))
                            .child("Ketuk QR untuk memperbesar"),
                    ),
            )
            .child(
                div()
                    .ml(px(16.0))
                    .flex()
                    .flex_col()
                    .flex_grow(1.0)
                    .min_w(px(0.0))
                    .child(
                        div()
                            .text_size(px(17.0))
                            .line_height(px(20.0))
                            .text_color(TM.text)
                            .child("Scan QRIS"),
                    )
                    .child(
                        div()
                            .mt(px(12.0))
                            .text_size(px(12.0))
                            .text_color(TM.muted)
                            .child("Tunjukkan bukti pembayaran ke kasir."),
                    )
                    .child(
                        div()
                            .mt(px(20.0))
                            .text_size(px(12.0))
                            .text_color(TM.muted)
                            .child("Sesi dibuka oleh kasir."),
                    ),
            );
        return div().child(block.mt(px(19.0)));
    }
    let block = div()
        .flex()
        .flex_col()
        .flex_shrink_0()
        .items_center()
        .w(px(449.0))
        .px(px(33.0))
        .pt(px(30.0))
        .child(
            div().w_full().child(
                div()
                    .text_size(px(11.0))
                    .text_color(TM.dim)
                    .child("BAYAR DI KASIR"),
            ),
        )
        .child(
            div().w_full().mt(px(3.0)).child(
                div()
                    .text_size(px(28.0))
                    .text_color(TM.text)
                    .child("Scan QRIS"),
            ),
        )
        .child(
            div()
                .mt(px(5.0))
                .w(px(200.0))
                .h(px(200.0))
                .flex()
                .items_center()
                .justify_center()
                .bg(rgb(0xFFFFFF))
                .child(qr_tap(app, 200.0, actions)),
        )
        .child(
            div()
                .mt(px(6.0))
                .text_size(px(caption))
                .text_color(TM.dim)
                .child("Ketuk QR untuk memperbesar"),
        )
        .child(
            div()
                .w_full()
                .mt(px(20.0))
                .text_size(px(12.0))
                .text_color(TM.muted)
                .line_height(px(18.0))
                .child("Tunjukkan bukti pembayaran ke kasir. Sesi dibuka oleh kasir."),
        )
        .child(
            div()
                .w_full()
                .mt(px(18.0))
                .text_size(px(12.0))
                .text_color(TM.muted)
                .line_height(px(18.0))
                .child("Belum punya akun? Minta kasir membuatkan sesi."),
        );
    let clickable = div()
        .id("qris-tile")
        .cursor_pointer()
        .on_click(move |_, window, cx| on_click(true, window, cx))
        .child(block);
    div().child(clickable)
}
