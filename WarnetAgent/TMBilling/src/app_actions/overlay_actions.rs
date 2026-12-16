use std::rc::Rc;

use crate::state::{Modal, PowerAction, TmApp};
use crate::ui::overlay::{ActFn, ModalFn, OverlayActions, TabFn, ToolFn, ToolId};
use gpui_kit::prelude::*;
use gpui_kit::*;

pub fn overlay_actions(cx: &mut Context<TmApp>) -> OverlayActions {
    let me = cx.entity();
    let afk_me = me.clone();
    let out_me = me.clone();
    let tab_me = me.clone();
    let tool_me = me.clone();
    let open_me = me.clone();
    let close_me = me.clone();
    let prev_me = me.clone();
    let next_me = me.clone();
    let pin_me = me.clone();
    let admin_me = me.clone();
    let confirm_me = me.clone();
    let power_me = me.clone();
    let pin_focus_me = me.clone();
    let admin_focus_me = me.clone();
    let launcher_tab_me = me.clone();
    let launcher_launch_me = me.clone();
    let launcher_open_me = me.clone();
    OverlayActions {
        focus_pin: Rc::new(move |_w: &mut Window, cx: &mut App| {
            pin_focus_me.update(cx, |_, cx| cx.notify());
        }) as ActFn,
        focus_admin: Rc::new(
            move |field: crate::state::LoginField, _w: &mut Window, cx: &mut App| {
                admin_focus_me.update(cx, |app, cx| {
                    app.login.admin_field = field;
                    cx.notify();
                });
            },
        ) as crate::ui::overlay::FocusFn,
        power_confirm: Rc::new(move |action: PowerAction, _w: &mut Window, cx: &mut App| {
            power_me.update(cx, |app, cx| {
                app.modal = None;
                app.run_power(action, cx);
            });
        }),
        logout_confirm: Rc::new(move |_w: &mut Window, cx: &mut App| {
            confirm_me.update(cx, |app, cx| {
                app.modal = None;
                app.overlay_logout(cx);
            });
        }) as ActFn,
        open: Rc::new(move |modal: Modal, _w: &mut Window, cx: &mut App| {
            open_me.update(cx, |app, cx| app.show_modal(modal, cx));
        }) as ModalFn,
        close: Rc::new(move |_w: &mut Window, cx: &mut App| {
            close_me.update(cx, |app, cx| {
                app.modal = None;
                app.modal_hold = false;
                cx.notify();
            });
        }) as ActFn,
        page_prev: Rc::new(move |_w: &mut Window, cx: &mut App| {
            prev_me.update(cx, |app, cx| {
                match app.modal {
                    Some(Modal::Menu) => app.menu_page = app.menu_page.saturating_sub(1).max(1),
                    Some(Modal::Paket) => app.paket_page = app.paket_page.saturating_sub(1).max(1),
                    _ => {}
                }
                cx.notify();
            });
        }) as ActFn,
        page_next: Rc::new(move |_w: &mut Window, cx: &mut App| {
            next_me.update(cx, |app, cx| {
                match app.modal {
                    Some(Modal::Menu) => app.menu_page += 1,
                    Some(Modal::Paket) => app.paket_page += 1,
                    _ => {}
                }
                cx.notify();
            });
        }) as ActFn,
        pin_submit: Rc::new(move |_w: &mut Window, cx: &mut App| {
            pin_me.update(cx, |app, cx| app.submit_pin(cx));
        }) as ActFn,
        admin_submit: Rc::new(move |_w: &mut Window, cx: &mut App| {
            admin_me.update(cx, |app, cx| app.submit_admin(cx));
        }) as ActFn,
        // minimize ke tray & kunci AFK lokal
        minimize: Rc::new(move |w: &mut Window, _cx: &mut App| {
            if let Some(h) = crate::platform::window_manager::hwnd(w) {
                crate::platform::window_manager::minimize_to_tray(h);
            }
        }) as ActFn,
        // Member terkunci langsung; hanya guest yang memilih PIN dulu.
        afk: Rc::new(move |_w: &mut Window, cx: &mut App| {
            afk_me.update(cx, |app, cx| app.lock_afk(cx));
        }) as ActFn,
        logout: Rc::new(move |_w: &mut Window, cx: &mut App| {
            out_me.update(cx, |app, cx| {
                app.show_modal(Modal::Logout, cx);
            });
        }) as ActFn,
        tab: Rc::new(move |tab: usize, _w: &mut Window, cx: &mut App| {
            tab_me.update(cx, |app, cx| {
                app.overlay_tab = tab;
                cx.notify();
            });
        }) as TabFn,
        tool: Rc::new(move |tool: ToolId, _w: &mut Window, cx: &mut App| {
            tool_me.update(cx, |app, cx| app.run_tool(tool, cx));
        }) as ToolFn,
        launcher_tab: Rc::new(move |tab: usize, _w: &mut Window, cx: &mut App| {
            launcher_tab_me.update(cx, |app, cx| {
                app.launcher_tab = tab;
                cx.notify();
            });
        }) as crate::ui::overlay::TabFn,
        launcher_launch: Rc::new(
            move |exe: String, args: Option<String>, _w: &mut Window, cx: &mut App| {
                launcher_launch_me.update(cx, |app, cx| {
                    app.launch_game(&exe, args.as_deref(), cx);
                });
            },
        ) as crate::ui::overlay::LaunchFn,
        open_launcher: Rc::new(move |w: &mut Window, cx: &mut App| {
            if let Some(h) = crate::platform::window_manager::hwnd(w) {
                crate::platform::window_manager::minimize_to_tray(h);
            }
            launcher_open_me.update(cx, |app, cx| {
                app.open_game_launcher(cx);
            });
        }) as ActFn,
    }
}
