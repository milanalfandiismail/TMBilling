use gpui_kit::prelude::*;
use gpui_kit::*;

use super::widgets::{error_banner, field, label};
use crate::state::{LoginField, TmApp};
use crate::theme::TM;
use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::kiosk::KioskActions;

pub(super) fn form(app: &TmApp, compact: bool, actions: &KioskActions) -> impl IntoElement {
    if compact {
        let submit = actions.submit.clone();
        let mut col = div().flex().flex_col().flex_shrink_0().w(px(350.0));
        col = col
            .child(
                div()
                    .text_size(px(24.0))
                    .line_height(px(26.0))
                    .text_color(TM.text)
                    .child("Masuk untuk bermain"),
            )
            .child(div().mt(px(18.0)).child(field(
                "kiosk-username",
                "Username",
                app,
                LoginField::Username,
                40.0,
                350.0,
                actions,
            )))
            .child(div().mt(px(16.0)).child(field(
                "kiosk-password",
                "Password",
                app,
                LoginField::Password,
                40.0,
                350.0,
                actions,
            )))
            .children(app.login.error.as_deref().map(error_banner))
            .child(
                div().mt(px(24.0)).child(
                    TmButton::new("Masuk", ButtonTone::Primary)
                        .height(48.0)
                        .width(350.0)
                        .id_prefix("kiosk-masuk")
                        .on_click(move |_, window, cx| submit(window, cx))
                        .render(),
                ),
            )
            .child(
                div()
                    .mt(px(22.0))
                    .text_size(px(11.0))
                    .text_color(TM.dim)
                    .child("Belum punya akun? Hubungi kasir."),
            );
        return col;
    }
    let (w, ih, bh) = (440.0, 40.0, 56.0);
    let submit = actions.submit.clone();
    let mut col = div().flex().flex_col().flex_shrink_0().w(px(w));
    col = col
        .child(
            div()
                .text_size(px(11.0))
                .text_color(TM.dim)
                .child("SELAMAT DATANG"),
        )
        .child(
            div()
                .mt(px(if compact { 6.0 } else { 5.0 }))
                .text_size(px(if compact { 24.0 } else { 30.0 }))
                .text_color(TM.text)
                .child("Masuk untuk bermain"),
        )
        .child(
            div()
                .mt(px(if compact { 12.0 } else { 35.0 }))
                .child(label("Username")),
        )
        .child(div().mt(px(if compact { 4.0 } else { 6.0 })).child(field(
            "kiosk-username",
            "Masukkan username",
            app,
            LoginField::Username,
            ih,
            w,
            actions,
        )))
        .child(
            div()
                .mt(px(if compact { 10.0 } else { 21.0 }))
                .child(label("Password")),
        )
        .child(div().mt(px(if compact { 4.0 } else { 6.0 })).child(field(
            "kiosk-password",
            "********",
            app,
            LoginField::Password,
            ih,
            w,
            actions,
        )))
        .children(app.login.error.as_deref().map(error_banner))
        .child(
            div().mt(px(if compact { 12.0 } else { 22.0 })).child(
                TmButton::new("Masuk", ButtonTone::Primary)
                    .height(bh)
                    .width(w)
                    .id_prefix("kiosk-masuk")
                    .on_click(move |_, window, cx| submit(window, cx))
                    .render(),
            ),
        )
        .child(
            div()
                .mt(px(if compact { 8.0 } else { 22.0 }))
                .text_size(px(11.0))
                .text_color(TM.dim)
                .child("Belum punya akun? Hubungi kasir."),
        );
    col
}
