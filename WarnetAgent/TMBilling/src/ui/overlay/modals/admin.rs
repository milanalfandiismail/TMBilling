use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::{LoginField, TmApp};
use crate::theme::TM;
use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::input::TmInput;
use crate::ui::overlay::OverlayActions;

use super::common::{click, click_focus, dialog, footer, tm_button};

pub(super) fn admin(app: &TmApp, actions: &OverlayActions) -> AnyElement {
    let field = |title: &'static str, input: AnyElement| {
        div()
            .flex()
            .flex_col()
            .gap(px(6.0))
            .child(div().text_size(px(11.0)).text_color(TM.muted).child(title))
            .child(input)
    };
    let mut body = div().flex().flex_col().gap(px(14.0));
    body = body
        .child(
            div()
                .id("admin-user")
                .on_click(click_focus(
                    actions.focus_admin.clone(),
                    LoginField::Username,
                ))
                .child(field(
                    "Username",
                    TmInput::new("Admin Username")
                        .value(app.login.admin_user.clone())
                        .height(44.0)
                        .focused(app.login.admin_field == LoginField::Username)
                        .caret(app.caret_on)
                        .render()
                        .into_any_element(),
                )),
        )
        .child(
            div()
                .id("admin-pass")
                .on_click(click_focus(
                    actions.focus_admin.clone(),
                    LoginField::Password,
                ))
                .child(field(
                    "Password",
                    TmInput::new("Password")
                        .value(app.login.admin_masked())
                        .height(44.0)
                        .focused(app.login.admin_field == LoginField::Password)
                        .caret(app.caret_on)
                        .render()
                        .into_any_element(),
                )),
        );
    if let Some(err) = app.login.error.clone() {
        body = body.child(div().text_size(px(11.0)).text_color(TM.danger).child(err));
    }
    let body = body.px(px(20.0)).py(px(18.0)).into_any_element();

    dialog(
        480.0,
        "Login Admin",
        body,
        footer(vec![
            tm_button("Batal", actions.close.clone()),
            TmButton::new("Masuk", ButtonTone::Primary)
                .height(44.0)
                .on_click(click(actions.admin_submit.clone()))
                .render()
                .into_any_element(),
        ]),
    )
}
