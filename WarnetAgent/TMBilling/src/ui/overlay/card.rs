#![allow(unused_imports)]
use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::platform::window::OverlayGeometry;
use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::overlay::{panels, OverlayActions};
use crate::ui::tabs::TmTabs;

mod actions;
mod badge;
mod extra_height;
mod header;
mod launcher_bar;
mod metrics;

pub use extra_height::extra_height;
pub use launcher_bar::{LAUNCHER_BAR_GAP, LAUNCHER_BAR_H};

pub fn card(app: &TmApp, geom: OverlayGeometry, actions: &OverlayActions) -> impl IntoElement {
    let compact = geom.width < 340.0;
    let scale = geom.width / 380.0;
    let m = metrics::metrics(scale, compact);
    if app.session.is_none() {
        return div().into_any_element();
    }
    let remaining = app.remaining_secs;
    let timer_color = if remaining <= 300 {
        TM.danger
    } else if remaining <= 600 {
        TM.warn
    } else {
        TM.text
    };
    let inner = geom.width - 2.0 * m.pad;
    let gap = if compact { 6.0 } else { 8.0 * scale };
    let col_w = (inner - gap) / 2.0;
    let tab_w = inner / 3.0;
    let extra_h = extra_height(
        app.overlay_tab,
        geom,
        app.session.as_ref().is_some_and(|s| s.is_member),
    );

    div()
        .flex()
        .flex_col()
        .w(px(geom.width))
        .h(px(geom.height + extra_h))
        .p(px(m.pad))
        .rounded(px(m.radius))
        .border_1()
        .border_color(TM.border)
        .bg(TM.card)
        .child(header::card_header(app, &m, compact, scale, actions))
        .child(
            div()
                .mt(px(m.timer_mt))
                .flex()
                .justify_center()
                .text_size(px(m.timer_font * 0.62))
                .line_height(px(m.timer_font * 0.72))
                .text_align(gpui_kit::TextAlign::Center)
                .font_weight(FontWeight::BOLD)
                .text_color(timer_color)
                .child(crate::state::timer_text(
                    app.is_admin_session || app.session.as_ref().is_some_and(|s| s.is_emergency),
                    remaining,
                )),
        )
        .child(actions::card_actions(&m, col_w, gap, actions))
        .child(
            div().mt(px(m.tab_mt)).child(
                TmTabs::new(vec!["Sesi", "Alat", "QRIS"], app.overlay_tab)
                    .id_prefix("ov-tab")
                    .active_color(TM.accent)
                    .item_width(tab_w)
                    .text_size(m.tab_font)
                    .underline_offset(5.0)
                    .on_change({
                        let tab = actions.tab.clone();
                        move |index, window, cx| tab(index, window, cx)
                    })
                    .render(),
            ),
        )
        .child(match app.overlay_tab {
            1 => div()
                .mt(px(m.row_mt))
                .child(panels::tools(app, scale, actions))
                .into_any_element(),
            2 => div()
                .mt(px(m.row_mt))
                .child(panels::qris(app, scale, actions))
                .into_any_element(),
            _ => div()
                .mt(px(m.row_mt))
                .child(panels::sesi(app, scale))
                .into_any_element(),
        })
        .child(launcher_bar::launcher_card_bar(
            scale, m.radius, compact, actions,
        ))
        .into_any_element()
}
