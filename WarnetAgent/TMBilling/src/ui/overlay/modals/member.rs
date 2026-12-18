use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::theme::TM;
use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::overlay::OverlayActions;

use super::common::{click, dialog, footer, row, text, value_text};

pub(super) fn member(app: &TmApp, actions: &OverlayActions) -> AnyElement {
    let Some(session) = app.session.as_ref() else {
        return scoped_close(actions);
    };
    let member = app.member_json.clone().unwrap_or(serde_json::Value::Null);
    let username = text(&member, "username").unwrap_or_else(|| "-".into());
    let nama = session.nama.clone();
    let grup = session.grup.to_uppercase();
    let saldo = match text(&member, "saldo_menit").and_then(|v| v.parse::<i64>().ok()) {
        Some(m) if m >= 60 => format!("{} Jam ({} Menit)", m / 60, m),
        Some(m) => format!("{m} Menit"),
        None => "-".into(),
    };
    let berlaku = text(&member, "kadaluarsa_pada_display")
        .or_else(|| text(&member, "kadaluarsa_pada"))
        .unwrap_or_else(|| "Tidak Terbatas".into());
    let daftar = text(&member, "dibuat_pada_display")
        .or_else(|| text(&member, "dibuat_pada"))
        .unwrap_or_else(|| "-".into());
    let hp = text(&member, "no_hp").unwrap_or_else(|| "-".into());
    let email = text(&member, "email").unwrap_or_else(|| "-".into());

    let body =
        div()
            .flex()
            .flex_col()
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap(px(8.0))
                    .pb(px(10.0))
                    .child(div().text_size(px(16.0)).text_color(TM.text).child(nama))
                    .child(div().text_size(px(16.0)).text_color(TM.accent).child(
                        if grup.is_empty() {
                            "-".to_string()
                        } else {
                            grup.clone()
                        },
                    )),
            )
            .child(
                div()
                    .text_size(px(11.0))
                    .text_color(TM.dim)
                    .child(format!("@{username}")),
            )
            .child(div().h(px(10.0)))
            .child(row("Grup Ruangan", value_text(grup, TM.text, false)))
            .child(row("Total Sisa Waktu", value_text(saldo, TM.accent, true)))
            .child(row(
                "Masa Aktif: Berlaku s/d",
                value_text(berlaku, TM.text, true),
            ))
            .child(row("No. WhatsApp / HP", value_text(hp, TM.text, false)))
            .child(row("Email", value_text(email, TM.text, false)))
            .child(row("Terdaftar Sejak", value_text(daftar, TM.muted, false)))
            .child(row(
                "Status Keanggotaan",
                value_text("Aktif".into(), TM.accent, false),
            ))
            .into_any_element();

    dialog(
        360.0,
        "Status Member",
        body,
        footer(vec![TmButton::new("Selesai", ButtonTone::Primary)
            .on_click(click(actions.close.clone()))
            .render()
            .into_any_element()]),
    )
}

fn scoped_close(actions: &OverlayActions) -> AnyElement {
    dialog(
        360.0,
        "Status Member",
        div()
            .h(px(80.0))
            .flex()
            .items_center()
            .child(
                div()
                    .text_size(px(12.0))
                    .text_color(TM.muted)
                    .child("Bukan sesi member."),
            )
            .into_any_element(),
        footer(vec![TmButton::new("Selesai", ButtonTone::Primary)
            .on_click(click(actions.close.clone()))
            .render()
            .into_any_element()]),
    )
}
