use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::{page_count, TmApp};
use crate::theme::TM;
use crate::ui::html;
use crate::ui::kiosk::KioskActions;
use crate::ui::pager::TmPager;

use super::paket::{paket_row, paket_rows, PAKET_PER_PAGE};

pub(super) fn body(app: &TmApp, compact: bool, actions: &KioskActions) -> impl IntoElement {
    let tab = app.login.info_tab;
    let page = app.login.info_page;
    if tab == 1 {
        let rows = paket_rows(app);
        let per = PAKET_PER_PAGE;
        let total = page_count(rows.len(), per);
        let from = (page.saturating_sub(1)) * per;
        let mut list = div().flex().flex_col().w_full();
        if rows.is_empty() {
            list = list.child(
                div()
                    .text_size(px(12.0))
                    .text_color(TM.dim)
                    .child("Belum ada paket aktif."),
            );
        }
        for (nama, ket, harga) in rows.into_iter().skip(from).take(per) {
            list = list.child(paket_row(nama, ket, harga));
        }
        return div()
            .flex()
            .flex_col()
            .w_full()
            .child(
                div()
                    .mt(px(16.0))
                    .text_size(px(if compact { 14.0 } else { 15.0 }))
                    .font_weight(FontWeight::SEMIBOLD)
                    .text_color(TM.text)
                    .child("Paket bermain"),
            )
            .child(
                div()
                    .mt(px(6.0))
                    .text_size(px(11.0))
                    .text_color(TM.dim)
                    .child("Harga per sesi, bayar di kasir."),
            )
            .child(div().mt(px(16.0)).child(list))
            .child(pager(app, total, compact, actions));
    }
    let announcement = app
        .cfg
        .as_ref()
        .and_then(|c| c.announcement.clone())
        .unwrap_or_default();
    let has_html = !announcement.trim().is_empty();
    let rules = if has_html {
        html::render_html(&announcement, if compact { 11.0 } else { 12.0 }, TM.muted)
    } else {
        div()
            .text_size(px(12.0))
            .text_color(TM.dim)
            .child("Tidak ada aturan aktif.")
            .into_any_element()
    };
    // HTML dari server sudah memuat judulnya sendiri; heading statis hanya untuk teks polos
    let heading = if has_html {
        div().into_any_element()
    } else {
        div()
            .mt(px(if compact { 0.0 } else { 14.0 }))
            .ml(px(if compact { 0.0 } else { 8.0 }))
            .text_size(px(if compact { 14.0 } else { 15.0 }))
            .when(compact, |d| d.line_height(px(16.0)))
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(TM.text)
            .child("Aturan Warnet")
            .into_any_element()
    };
    div().flex().flex_col().w_full().child(heading).child(
        div()
            .flex()
            .flex_col()
            .mt(px(8.0))
            .overflow_hidden()
            .child(rules),
    )
}

fn pager(app: &TmApp, total: usize, compact: bool, actions: &KioskActions) -> impl IntoElement {
    let page = app.login.info_page;
    let on_change = actions.page.clone();
    let (w, h) = if compact {
        (108.0, 24.0)
    } else {
        (132.0, 28.0)
    };
    div()
        .mt(px(12.0))
        .w_full()
        .flex()
        .flex_row()
        .justify_end()
        .child(
            TmPager::new(page, total, w, h)
                .id_prefix("kiosk-pager")
                .on_change(move |p, w, cx| on_change(p, w, cx))
                .render(),
        )
}
