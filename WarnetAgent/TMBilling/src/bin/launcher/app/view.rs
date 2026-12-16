use gpui_kit::component::scroll::ScrollableElement;
use gpui_kit::prelude::*;
use gpui_kit::*;

use tmbilling_core::theme::TM;
use tmbilling_core::ui::launcher::{card, layout};

use super::{filter, grid, LauncherApp, LauncherModal};

pub(super) fn render_launcher(
    app: &LauncherApp,
    window: &mut Window,
    cx: &mut Context<LauncherApp>,
) -> impl IntoElement {
    let vp = window.viewport_size();
    let vp_w = f32::from(vp.width);
    let (_cols, metrics) = card::get_metrics_for_width(vp_w);

    let resolution_label = filter::resolution_label(vp_w);

    let filtered = filter::filter_games(&app.games, app.active_tab, &app.search_query);
    let count = filtered.len();

    let entity = cx.entity().clone();

    let grid = grid::build_grid(entity.clone(), &filtered, metrics);

    let ent_tab = entity.clone();
    let on_tab = move |idx: usize, _w: &mut Window, cx: &mut App| {
        ent_tab.update(cx, |this, cx| {
            this.active_tab = idx;
            cx.notify();
        });
    };

    let ent_search = entity.clone();
    let on_search_click = move |_w: &mut Window, cx: &mut App| {
        ent_search.update(cx, |this, cx| {
            this.search_focused = true;
            this.caret_on = true;
            cx.notify();
        });
    };

    let on_close: tmbilling_core::ui::overlay::ActFn = std::rc::Rc::new(|_w, _cx| {
        tmbilling_core::platform::single_instance::restore_exe("TMBilling.exe");
        std::process::exit(0);
    });

    let mut root = div()
        .size_full()
        .bg(TM.bg)
        .flex()
        .flex_col()
        .justify_between()
        .track_focus(&app.focus_handle)
        .capture_key_down(cx.listener(LauncherApp::on_key))
        // Bagian Atas: Navbar & Subheader Controls
        .child(
            div()
                .flex()
                .flex_col()
                .w_full()
                .child(layout::navbar(
                    &app.search_query,
                    &app.time_countdown,
                    app.search_focused,
                    app.caret_on,
                    on_search_click,
                    Some(on_close),
                ))
                .child(layout::subheader(
                    app.active_tab,
                    count,
                    resolution_label,
                    on_tab,
                )),
        )
        // Bagian Tengah: Scrollable Grid Area
        .child(
            div()
                .flex_1()
                .w_full()
                .overflow_y_scrollbar()
                .px(px(32.0))
                .py(px(16.0))
                .child(grid),
        )
        // Bagian Bawah: Footer Dock
        .child(layout::footer(&app.pc_kode));

    if let Some(ref modal) = app.active_modal {
        let ent = entity.clone();
        let modal_elem: AnyElement = match modal {
            LauncherModal::Launching { name, tick } => {
                layout::modal_launching(name, *tick, move |_w, cx| {
                    ent.update(cx, |app, cx| {
                        app.active_modal = None;
                        app.modal_epoch += 1;
                        cx.notify();
                    });
                })
                .into_any_element()
            }
            LauncherModal::Error { title, message } => {
                layout::modal_error(title, message, move |_w, cx| {
                    ent.update(cx, |app, cx| {
                        app.active_modal = None;
                        cx.notify();
                    });
                })
                .into_any_element()
            }
        };
        root = root.child(modal_elem);
    }

    root
}
