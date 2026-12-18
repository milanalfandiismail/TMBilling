use gpui_kit::prelude::*;
use gpui_kit::*;

use super::form::form;
use super::qris::qris_block;
use super::widgets::card;
use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::kiosk::KioskActions;

fn hero(app: &TmApp, compact: bool, actions: &KioskActions) -> impl IntoElement {
    if compact {
        return card()
            .flex_shrink_0()
            .w_full()
            .h(px(300.0))
            .p(px(20.0))
            .flex()
            .flex_row()
            .items_start()
            .justify_between()
            .child(form(app, true, actions))
            .child(qris_block(app, true, actions));
    }
    card()
        .w(px(1055.0))
        .h(px(559.0))
        .pt(px(29.0))
        .pl(px(32.0))
        .pr(px(6.0))
        .flex()
        .flex_row()
        .justify_between()
        .child(
            div()
                .flex()
                .flex_col()
                .h_full()
                .child(form(app, false, actions))
                .child(div().flex_1())
                .child(div().text_size(px(10.0)).text_color(TM.dim).child(format!(
                    "TMBilling v{} · {}",
                    env!("CARGO_PKG_VERSION"),
                    version_suffix(app)
                )))
                .child(div().h(px(48.0))),
        )
        .child(qris_block(app, false, actions))
}

fn version_suffix(app: &TmApp) -> String {
    if app.pc_kode.is_empty() {
        "PC".to_string()
    } else {
        app.pc_kode.clone()
    }
}

pub fn screen(app: &TmApp, compact: bool, actions: &KioskActions) -> impl IntoElement {
    hero(app, compact, actions)
}
