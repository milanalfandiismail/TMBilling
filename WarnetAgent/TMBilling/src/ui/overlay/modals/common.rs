use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::LoginField;
use crate::theme::{c, TM};
use crate::ui::button::{ButtonTone, TmButton};
use crate::ui::overlay::{ActFn, FocusFn};

/// Penghubung ActFn (tanpa ClickEvent) ke handler gpui.
pub(super) fn click(f: ActFn) -> impl Fn(&ClickEvent, &mut Window, &mut App) + 'static {
    // klik di dalam modal tidak boleh diteruskan ke layar di belakangnya
    move |_: &ClickEvent, window, cx| {
        cx.stop_propagation();
        f(window, cx);
    }
}

pub(super) fn text(v: &serde_json::Value, key: &str) -> Option<String> {
    v.get(key).and_then(|x| x.as_str()).map(str::to_string)
}

pub fn rupiah(n: i64) -> String {
    let digits = n.abs().to_string();
    let mut out = String::new();
    for (i, ch) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i).is_multiple_of(3) {
            out.push('.');
        }
        out.push(ch);
    }
    format!("Rp {out}")
}

pub(super) fn row(label: &'static str, value: impl IntoElement) -> impl IntoElement {
    div()
        .flex()
        .items_center()
        .justify_between()
        .h(px(30.0))
        .border_b_1()
        .border_color(c(0x1C1C1C))
        .child(div().text_size(px(11.0)).text_color(TM.muted).child(label))
        .child(value)
}

pub(super) fn value_text(v: String, tone: Rgba, mono: bool) -> impl IntoElement {
    let mut el = div().text_size(px(12.0)).text_color(tone).child(v);
    if mono {
        el = el.font_family("Consolas");
    }
    el
}

pub(super) fn scrim(inner: impl IntoElement + 'static) -> AnyElement {
    div()
        .id("tm-scrim")
        // occlude menahan klik supaya tidak menembus ke tile QRIS di belakangnya
        .occlude()
        .on_click(|_: &ClickEvent, _: &mut Window, cx: &mut App| cx.stop_propagation())
        .absolute()
        .top(px(0.0))
        .left(px(0.0))
        .w_full()
        .h_full()
        .flex()
        .items_center()
        .justify_center()
        .bg(c(0x000000))
        .child(inner)
        .into_any_element()
}

pub(super) fn dialog(
    width: f32,
    title: &'static str,
    body: AnyElement,
    footer: AnyElement,
) -> AnyElement {
    div()
        .flex()
        .flex_col()
        .w(px(width))
        .rounded(px(TM.radius_lg))
        .bg(TM.card)
        .border_1()
        .border_color(TM.border)
        .child(
            div()
                .px(px(16.0))
                .h(px(46.0))
                .flex()
                .items_center()
                .text_size(px(13.0))
                .text_color(TM.text)
                .child(title),
        )
        .child(div().h(px(1.0)).w_full().bg(TM.border))
        .child(div().px(px(16.0)).py(px(10.0)).child(body))
        .child(div().h(px(1.0)).w_full().bg(TM.border))
        .child(
            div()
                .px(px(16.0))
                .h(px(56.0))
                .flex()
                .items_center()
                .child(footer),
        )
        .into_any_element()
}

pub(super) fn footer(actions_list: Vec<AnyElement>) -> AnyElement {
    let mut el = div().flex().flex_row().w_full().justify_end().gap(px(8.0));
    for a in actions_list {
        el = el.child(a);
    }
    el.into_any_element()
}

pub(super) fn pager_button(label: &'static str, on_click: ActFn) -> AnyElement {
    TmButton::new(label, ButtonTone::Ghost)
        .width(32.0)
        .height(32.0)
        .on_click(click(on_click))
        .render()
        .into_any_element()
}

pub(super) fn click_focus(
    f: FocusFn,
    field: LoginField,
) -> impl Fn(&ClickEvent, &mut Window, &mut App) {
    move |_: &ClickEvent, window, cx| {
        cx.stop_propagation();
        f(field, window, cx);
    }
}

pub(super) fn tm_button(label: &'static str, on_click: ActFn) -> AnyElement {
    TmButton::new(label, ButtonTone::Ghost)
        .on_click(click(on_click))
        .render()
        .into_any_element()
}
