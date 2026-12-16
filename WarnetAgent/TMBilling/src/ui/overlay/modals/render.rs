use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::{Modal, TmApp};
use crate::ui::overlay::OverlayActions;

use super::admin::admin;
use super::afk::afk_pin;
use super::common::scrim;
use super::detail::detail;
use super::logout::logout;
use super::member::member;
use super::menu::menu;
use super::paket::paket;
use super::power::power_confirm;
use super::qris::qris_full;

pub fn render(app: &TmApp, actions: &OverlayActions) -> Option<AnyElement> {
    let modal = app.modal?;
    Some(match modal {
        Modal::Member => scrim(member(app, actions)),
        Modal::Menu => scrim(menu(app, actions)),
        Modal::Paket => scrim(paket(app, actions)),
        Modal::Launcher => scrim(div().into_any_element()),
        Modal::Detail(index) => scrim(detail(app, actions, index)),
        Modal::QrisFull => qris_full(app, actions),
        Modal::AfkPin => scrim(afk_pin(app, actions)),
        Modal::Logout => scrim(logout(actions)),
        Modal::Admin => scrim(admin(app, actions)),
        Modal::Power(action) => scrim(power_confirm(action, actions)),
    })
}
