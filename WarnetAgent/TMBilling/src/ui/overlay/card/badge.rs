use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::ui::badge::{badge_colors, BadgeTone, TmBadge};

pub(super) fn badge_chip(app: &TmApp, compact: bool, scale: f32) -> AnyElement {
    let Some(session) = app.session.as_ref() else {
        return div().into_any_element();
    };
    let admin = app.is_admin_session || session.is_emergency;
    let tone = if admin || session.is_member {
        BadgeTone::Accent
    } else {
        BadgeTone::Muted
    };
    let label = if admin {
        "Admin"
    } else if session.is_member {
        "Member"
    } else {
        "Guest"
    };
    if !compact {
        return TmBadge::new(label, tone).render().into_any_element();
    }
    let (bg, fg) = badge_colors(tone);
    div()
        .flex()
        .items_center()
        .h(px(18.0))
        .px(px(6.0))
        .rounded(px(3.0))
        .bg(bg)
        .text_size(px(9.0 * scale / 0.837))
        .text_color(fg)
        .child(label)
        .into_any_element()
}
