use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::{LoginField, TmApp};
use crate::theme::{c, TM};
use crate::ui::kiosk::KioskActions;

pub(super) fn card() -> Div {
    div()
        .rounded(px(TM.radius_xl))
        .bg(TM.card)
        .border_1()
        .border_color(TM.border)
}

pub(super) fn label(text: &'static str) -> impl IntoElement {
    div().text_size(px(12.0)).text_color(TM.muted).child(text)
}

pub(super) fn field(
    id: &'static str,
    placeholder: &'static str,
    app: &TmApp,
    kind: LoginField,
    height: f32,
    width: f32,
    actions: &KioskActions,
) -> impl IntoElement {
    let focused = app.login.field == kind;
    let value = match kind {
        LoginField::Username => app.login.username.clone(),
        LoginField::Password => app.login.masked_password(),
    };
    let on_click = actions.field.clone();
    div()
        .id(id)
        .flex_shrink_0()
        .w(px(width))
        .h(px(height))
        .px(px(12.0))
        .flex()
        .items_center()
        .rounded(px(TM.radius_md))
        .bg(TM.card)
        .border_1()
        .border_color(if focused { TM.accent } else { TM.border })
        .cursor_pointer()
        .on_click(move |_, window, cx| on_click(kind, window, cx))
        .child(
            div()
                .flex()
                .items_center()
                .when(focused && value.is_empty(), |d| {
                    d.child(crate::ui::input::caret(app.caret_on))
                })
                .child(
                    div()
                        .text_size(px(13.0))
                        .text_color(if value.is_empty() { TM.dim } else { TM.text })
                        .child(value.clone()),
                )
                .when(value.is_empty(), |d| {
                    d.child(
                        div()
                            .text_size(px(13.0))
                            .text_color(TM.dim)
                            .child(placeholder),
                    )
                })
                .when(focused && !value.is_empty(), |d| {
                    d.child(crate::ui::input::caret(app.caret_on))
                }),
        )
}

/// Banner galat login (figcraft kiosk/login-error).
pub(super) fn error_banner(msg: &str) -> impl IntoElement {
    div()
        .mt(px(12.0))
        .w_full()
        .px(px(12.0))
        .py(px(9.0))
        .rounded(px(TM.radius_sm))
        .bg(c(0x2A1414))
        .border_1()
        .border_color(TM.danger)
        .text_size(px(12.0))
        .text_color(TM.danger)
        .child(msg.to_string())
}
