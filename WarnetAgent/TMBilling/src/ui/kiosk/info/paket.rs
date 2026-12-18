use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::TM;

pub(super) const PAKET_PER_PAGE: usize = 4;

fn durasi(menit: i64) -> String {
    if menit > 0 && menit % 60 == 0 {
        format!("{} Jam", menit / 60)
    } else {
        format!("{menit} Menit")
    }
}

fn rupiah(n: i64) -> String {
    let s = n.abs().to_string();
    let mut out = String::new();
    for (i, ch) in s.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 {
            out.push('.');
        }
        out.push(ch);
    }
    let rev: String = out.chars().rev().collect();
    format!("Rp {rev}")
}

/// (nama, keterangan, harga) dari konfigurasi server.
pub(super) fn paket_rows(app: &TmApp) -> Vec<(String, String, String)> {
    let Some(cfg) = &app.cfg else {
        return Vec::new();
    };
    cfg.paket
        .iter()
        .filter_map(|p| {
            let nama = p.get("nama")?.as_str()?.to_string();
            let menit = p.get("durasi_menit").and_then(|v| v.as_i64()).unwrap_or(0);
            let harga = p.get("harga").and_then(|v| v.as_i64()).unwrap_or(0);
            Some((nama, durasi(menit), rupiah(harga)))
        })
        .collect()
}

pub(super) fn paket_row(nama: String, ket: String, harga: String) -> impl IntoElement {
    div()
        .flex_shrink_0()
        .w_full()
        .h(px(64.0))
        .flex()
        .flex_row()
        .items_center()
        .justify_between()
        .child(
            div()
                .flex()
                .flex_col()
                .gap(px(4.0))
                .child(div().text_size(px(13.0)).text_color(TM.text).child(nama))
                .child(div().text_size(px(11.0)).text_color(TM.dim).child(ket)),
        )
        .child(div().text_size(px(17.0)).text_color(TM.text).child(harga))
}
