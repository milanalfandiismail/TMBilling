use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::{c, TM};
use crate::ui::kiosk::login::qr_image;
use crate::ui::overlay::OverlayActions;

pub(super) fn qris_full(app: &TmApp, actions: &OverlayActions) -> AnyElement {
    div()
        .absolute()
        .top(px(0.0))
        .left(px(0.0))
        .w_full()
        .h_full()
        .flex()
        .flex_col()
        .items_center()
        .justify_center()
        .bg(c(0x050505))
        .id("qris-full")
        .cursor_pointer()
        .on_click({
            let close = actions.close.clone();
            move |_: &ClickEvent, window, cx| close(window, cx)
        })
        .child(
            div()
                .flex()
                .items_center()
                .justify_center()
                .w(px(420.0))
                .h(px(420.0))
                .child(qr_tile_block(app, 400.0)),
        )
        .child(
            div()
                .mt(px(12.0))
                .text_size(px(11.0))
                .text_color(TM.dim)
                .child("Ketuk di mana saja untuk menutup"),
        )
        .into_any_element()
}

fn qr_tile_block(app: &TmApp, size: f32) -> impl IntoElement {
    div()
        .flex()
        .items_center()
        .justify_center()
        .w(px(size))
        .h(px(size))
        .bg(c(0xFFFFFF))
        .child(qr_image(app, size - 24.0))
}
