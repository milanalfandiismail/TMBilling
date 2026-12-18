use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::kiosk::KioskActions;
use crate::ui::tabs::TmTabs;

use super::body::body;

pub fn screen(app: &TmApp, compact: bool, actions: &KioskActions) -> impl IntoElement {
    let on_change = actions.tab.clone();
    let tabs = TmTabs::new(vec!["Aturan", "Paket"], app.login.info_tab)
        .id_prefix("kiosk-info")
        .item_width(if compact { 120.0 } else { 152.0 })
        .on_change(move |i, window, cx| on_change(i, window, cx))
        .render();
    if compact {
        return div()
            .flex_shrink_0()
            .mt(px(16.0))
            .w_full()
            .h(px(200.0))
            .p(px(20.0))
            .rounded(px(TM.radius_xl))
            .bg(TM.card)
            .border_1()
            .border_color(TM.border)
            .flex()
            .flex_col()
            .when(!compact, |d| d.child(tabs))
            .child(body(app, true, actions));
    }
    div()
        .w(px(752.0))
        .h(px(559.0))
        .p(px(32.0))
        .rounded(px(TM.radius_xl))
        .bg(TM.card)
        .border_1()
        .border_color(TM.border)
        .flex()
        .flex_col()
        .child(div().ml(px(16.0)).w(px(448.0)).child(tabs))
        .child(body(app, false, actions))
}
