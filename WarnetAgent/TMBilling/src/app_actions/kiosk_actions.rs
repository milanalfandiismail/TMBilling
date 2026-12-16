use std::rc::Rc;

use crate::state::{LoginField, Modal, PowerAction, TmApp};
use crate::ui::kiosk::KioskActions;
use gpui_kit::prelude::*;
use gpui_kit::*;

pub(in crate::app) fn kiosk_actions(cx: &mut Context<TmApp>) -> KioskActions {
    let me = cx.entity();
    let field_me = me.clone();
    let submit_me = me.clone();
    let power_me = me.clone();
    let qris_me = me.clone();
    let tab_me = me.clone();
    let page_me = me.clone();
    KioskActions {
        field: Rc::new(move |field: LoginField, _w: &mut Window, cx: &mut App| {
            field_me.update(cx, |app, cx| {
                app.login.field = field;
                cx.notify();
            });
        }),
        submit: Rc::new(move |_w: &mut Window, cx: &mut App| {
            submit_me.update(cx, |app, cx| app.submit_login(cx));
        }),
        power: Rc::new(
            move |action: Option<PowerAction>, _w: &mut Window, cx: &mut App| {
                power_me.update(cx, |app, cx| {
                    app.modal = action.map(Modal::Power);
                    cx.notify();
                });
            },
        ),
        qris: Rc::new(move |open: bool, _w: &mut Window, cx: &mut App| {
            qris_me.update(cx, |app, cx| {
                app.modal = if open { Some(Modal::QrisFull) } else { None };
                cx.notify();
            });
        }),
        tab: Rc::new(move |tab: usize, _w: &mut Window, cx: &mut App| {
            tab_me.update(cx, |app, cx| {
                app.login.info_tab = tab;
                app.login.info_page = 1;
                cx.notify();
            });
        }),
        page: Rc::new(move |page: usize, _w: &mut Window, cx: &mut App| {
            page_me.update(cx, |app, cx| {
                app.login.info_page = page;
                cx.notify();
            });
        }),
    }
}
