use std::rc::Rc;

use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::{power_title, PowerAction};
use crate::theme::TM;
use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::overlay::OverlayActions;

use super::common::{click, dialog, footer, tm_button};

pub(super) fn power_confirm(action: PowerAction, actions: &OverlayActions) -> AnyElement {
    let verb = match action {
        PowerAction::Restart => "Ya, Restart",
        PowerAction::Shutdown => "Ya, Matikan",
    };
    let body = div()
        .px(px(20.0))
        .py(px(18.0))
        .text_size(px(12.0))
        .text_color(TM.muted)
        .child("Sesi bermain akan dihentikan dan semua aplikasi ditutup.")
        .into_any_element();
    let confirm = actions.power_confirm.clone();
    dialog(
        420.0,
        power_title(action),
        body,
        footer(vec![
            tm_button("Batal", actions.close.clone()),
            TmButton::new(verb, ButtonTone::Danger)
                .on_click(click(Rc::new(move |w: &mut Window, cx: &mut App| {
                    confirm(action, w, cx)
                })))
                .render()
                .into_any_element(),
        ]),
    )
}
