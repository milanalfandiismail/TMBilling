use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::theme::TM;
use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::overlay::OverlayActions;

use super::common::{click, dialog, footer, tm_button};

pub(super) fn logout(actions: &OverlayActions) -> AnyElement {
    dialog(
        380.0,
        "Selesai Bermain",
        div()
            .text_size(px(12.0))
            .text_color(TM.muted)
            .child("Sisa waktu member tetap tersimpan di akun. Sesi guest berakhir dan sisa waktunya hangus.")
            .into_any_element(),
        footer(vec![
            tm_button("Batal", actions.close.clone()),
            TmButton::new("Logout", ButtonTone::Danger)
                .on_click(click(actions.logout_confirm.clone()))
                .render()
                .into_any_element(),
        ]),
    )
}
