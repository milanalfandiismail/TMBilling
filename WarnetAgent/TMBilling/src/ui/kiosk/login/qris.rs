use gpui_kit::prelude::*;
use gpui_kit::*;

use super::qr::qr_tap;
use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::kiosk::KioskActions;

pub(super) fn qris_block(app: &TmApp, compact: bool, actions: &KioskActions) -> impl IntoElement {
    let caption = 10.0;
    let on_click = actions.qris.clone();
    let mut block = if compact {
        div().flex().flex_shrink_0().flex_row().items_start()
    } else {
        div()
            .flex()
            .flex_col()
            .flex_shrink_0()
            .items_center()
            .px(px(33.0))
            .pt(px(30.0))
            .rounded(px(TM.radius_xl))
            .border_1()
            .border_color(TM.border)
    };
    if compact {
        let tile = div()
            .flex_shrink_0()
            .w(px(96.0))
            .h(px(96.0))
            .p(px(6.0))
            .rounded(px(2.0))
            .bg(rgb(0xFFFFFF))
            .child(qr_tap(app, 84.0, actions));
        block = block
            .w(px(404.0))
            .h(px(200.0))
            .p(px(20.0))
            .bg(TM.surface)
            .rounded(px(TM.radius_xl))
            .border_1()
            .border_color(TM.border)
            .child(
                div().flex().flex_col().flex_shrink_0().child(tile).child(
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
    block = block
        .w(px(449.0))
        .h(px(423.0))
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
        .child(div().mt(px(5.0)).child(qr_tap(app, 200.0, actions)))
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
