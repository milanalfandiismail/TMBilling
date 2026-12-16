use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::overlay::OverlayActions;

use super::common::{dialog, footer, pager_button, rupiah, text, tm_button};

pub(super) fn menu(app: &TmApp, actions: &OverlayActions) -> AnyElement {
    let items = app.cfg.as_ref().map(|c| c.menu.as_slice()).unwrap_or(&[]);
    let per_page = 4usize;
    let total = items.len().div_ceil(per_page);
    let total = total.max(1);
    let page = app.menu_page.clamp(1, total);
    let start = (page - 1) * per_page;

    let mut list = div().flex().flex_col().w(px(360.0));
    for (offset, item) in items.iter().skip(start).take(per_page).enumerate() {
        let index = start + offset;
        let nama = text(item, "nama").unwrap_or_else(|| "-".into());
        let harga = item.get("harga").and_then(|v| v.as_i64()).unwrap_or(0);
        let kategori = text(item, "kategori").unwrap_or_else(|| "Menu".into());
        let stok = item.get("stok").and_then(|v| v.as_i64());
        let stok_str = match stok {
            Some(s) if s > 0 => format!("{kategori} · Stok {s}"),
            Some(_) => format!("{kategori} · Habis"),
            None => kategori,
        };
        list = list.child(
            div()
                .id(("menu-row", index))
                .flex()
                .items_center()
                .justify_between()
                .h(px(44.0))
                .px(px(6.0))
                .rounded(px(TM.radius_md))
                .child(
                    div()
                        .flex()
                        .flex_col()
                        .child(div().text_size(px(12.0)).text_color(TM.text).child(nama))
                        .child(div().text_size(px(10.0)).text_color(TM.dim).child(stok_str)),
                )
                .child(
                    div()
                        .text_size(px(12.0))
                        .text_color(TM.accent)
                        .font_family("Consolas")
                        .child(rupiah(harga)),
                ),
        );
    }
    if items.is_empty() {
        list = list.child(
            div().h(px(88.0)).flex().items_center().child(
                div()
                    .text_size(px(12.0))
                    .text_color(TM.dim)
                    .child("Belum ada menu aktif."),
            ),
        );
    }

    let body = div()
        .flex()
        .flex_col()
        .child(list)
        .child(
            div()
                .flex()
                .items_center()
                .justify_between()
                .h(px(28.0))
                .child(
                    div()
                        .text_size(px(11.0))
                        .text_color(TM.dim)
                        .child("Pesan langsung ke kasir."),
                )
                .child(
                    div()
                        .text_size(px(11.0))
                        .text_color(TM.muted)
                        .font_family("Consolas")
                        .child(format!("{page} / {total}")),
                ),
        )
        .into_any_element();

    dialog(
        420.0,
        "Daftar Menu",
        body,
        footer(vec![
            pager_button("<", actions.page_prev.clone()),
            pager_button(">", actions.page_next.clone()),
            tm_button("Tutup", actions.close.clone()),
        ]),
    )
}
