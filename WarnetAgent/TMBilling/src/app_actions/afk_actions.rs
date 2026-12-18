use std::rc::Rc;

use crate::state::TmApp;
use gpui_kit::prelude::*;
use gpui_kit::*;

pub(in crate::app) fn afk_actions(cx: &mut Context<TmApp>) -> crate::ui::kiosk::afk::AfkActions {
    let submit_me = cx.entity();
    crate::ui::kiosk::afk::AfkActions {
        submit: Rc::new(move |_w: &mut Window, cx: &mut App| {
            submit_me.update(cx, |app, cx| app.submit_afk(cx));
        }),
    }
}
