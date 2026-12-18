use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::input::TmInput;
use crate::ui::overlay::OverlayActions;

use super::common::{click, dialog, footer, tm_button};

pub(super) fn afk_pin(app: &TmApp, actions: &OverlayActions) -> AnyElement {
    let hint = if app.pin.chars().count() >= 4 {
        String::new()
    } else {
        "PIN minimal 4 karakter!".to_string()
    };
    let body = div()
        .flex()
        .flex_col()
        .child(
            div()
                .text_size(px(12.0))
                .text_color(TM.muted)
                .child("Masukkan PIN untuk mengunci meja."),
        )
        .child(div().h(px(10.0)))
        .child(
            div()
                .id("pin-field")
                .cursor_pointer()
                .on_click(click(actions.focus_pin.clone()))
                .child(match app.pin.is_empty() {
                    true => TmInput::new("Buat PIN / Password")
                        .height(40.0)
                        .focused(true)
                        .caret(app.caret_on)
                        .render()
                        .into_any_element(),
                    false => TmInput::new("Buat PIN / Password")
                        .value(app.pin_masked())
                        .height(40.0)
                        .focused(true)
                        .caret(app.caret_on)
                        .render()
                        .into_any_element(),
                }),
        )
        .child(
            div()
                .pt(px(6.0))
                .text_size(px(10.0))
                .text_color(TM.danger)
                .child(hint),
        )
        .children(app.afk_error.clone().map(|err| {
            div()
                .pt(px(6.0))
                .text_size(px(10.0))
                .text_color(TM.danger)
                .child(err)
        }))
        .into_any_element();

    dialog(
        360.0,
        "Kunci Meja",
        body,
        footer(vec![
            tm_button("Batal", actions.close.clone()),
            TmButton::new("Kunci Meja", ButtonTone::Warn)
                .on_click(click(actions.pin_submit.clone()))
                .render()
                .into_any_element(),
        ]),
    )
}
