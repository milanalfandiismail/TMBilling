use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::overlay::OverlayActions;

use super::common::{dialog, footer, rupiah, text, tm_button};

pub(super) fn detail(app: &TmApp, actions: &OverlayActions, index: usize) -> AnyElement {
    let items = app.cfg.as_ref().map(|c| c.menu.clone()).unwrap_or_default();
    let item = items.get(index);
    let nama = item
        .and_then(|i| text(i, "nama"))
        .unwrap_or_else(|| "-".into());
    let harga = item
        .and_then(|i| i.get("harga"))
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let stok = item.and_then(|i| i.get("stok")).and_then(|v| v.as_i64());

    let mut body = div()
        .flex()
        .flex_col()
        .items_center()
        .child(
            div()
                .flex()
                .items_center()
                .justify_center()
                .w(px(120.0))
                .h(px(120.0))
                .rounded(px(TM.radius_md))
                .bg(TM.surface)
                .border_1()
                .border_color(TM.border)
                .child(
                    div()
                        .w(px(34.0))
                        .h(px(24.0))
                        .rounded(px(3.0))
                        .border_1()
                        .border_color(TM.border_strong),
                ),
        )
        .child(div().h(px(10.0)))
        .child(div().text_size(px(13.0)).text_color(TM.text).child(nama))
        .child(
            div()
                .text_size(px(13.0))
                .text_color(TM.accent)
                .font_family("Consolas")
                .child(rupiah(harga)),
        );
    if let Some(stok) = stok {
        body = body.child(
            div()
                .pt(px(6.0))
                .text_size(px(11.0))
                .text_color(TM.muted)
                .child(format!("Sisa stok: {stok}")),
        );
    }

    dialog(
        360.0,
        "Detail Menu",
        body.into_any_element(),
        footer(vec![tm_button("Kembali", actions.close.clone())]),
    )
}
