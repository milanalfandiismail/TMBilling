use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::overlay::OverlayActions;

use super::metrics::Metrics;

pub(super) fn card_actions(
    m: &Metrics,
    col_w: f32,
    gap: f32,
    actions: &OverlayActions,
) -> impl IntoElement {
    let afk_click = actions.afk.clone();
    let logout_click = actions.logout.clone();

    div()
        .mt(px(m.btn_mt))
        .flex()
        .flex_row()
        .gap(px(gap))
        .child(
            TmButton::new("Lock / AFK", ButtonTone::Ghost)
                .width(col_w)
                .height(m.btn_h)
                .on_click(move |_, window, cx| afk_click(window, cx))
                .render(),
        )
        .child(
            TmButton::new("Logout", ButtonTone::Danger)
                .width(col_w)
                .height(m.btn_h)
                .on_click(move |_, window, cx| logout_click(window, cx))
                .render(),
        )
}
