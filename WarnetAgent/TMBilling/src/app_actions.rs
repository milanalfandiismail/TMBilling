use crate::platform::window::overlay_geometry;
use crate::platform::window_manager as wm;
use crate::state::{self, TmApp};
use crate::ui::overlay::card as overlay_card_mod;
use gpui_kit::prelude::*;
use gpui_kit::*;

#[path = "app_actions/afk_actions.rs"]
mod afk_actions_impl;
#[path = "app_actions/kiosk_actions.rs"]
mod kiosk_actions_impl;
#[path = "app_actions/launcher.rs"]
mod launcher;
#[path = "app_actions/modal_actions.rs"]
mod modal_actions;
#[path = "app_actions/overlay_actions.rs"]
mod overlay_actions_impl;
#[path = "app_actions/window_layout.rs"]
mod window_layout;
#[path = "app_actions/kiosk_restore.rs"]
mod kiosk_restore;

pub(super) use afk_actions_impl::afk_actions;
pub(super) use kiosk_actions_impl::kiosk_actions;
pub(super) use modal_actions::action_error_text;
pub use overlay_actions_impl::overlay_actions;

impl TmApp {
    /// Tahan layar hitam 500 ms sebelum isi layar penuh dilukis.
    pub(super) fn hold_screen(&mut self, cx: &mut Context<Self>) {
        self.modal_hold = true;
        self.hold_resized = false;
        cx.spawn(async move |this, cx| {
            cx.background_executor()
                .timer(std::time::Duration::from_millis(500))
                .await;
            this.update(cx, |app, cx| {
                app.modal_hold = false;
                cx.notify();
            })
            .ok();
        })
        .detach();
        cx.notify();
    }

    pub(super) fn sync_window(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        use std::sync::atomic::Ordering;
        let overlay = self.session.is_some() && !self.is_afk;
        let fullscreen_modal = self.is_afk || crate::state::modal_fullscreen(self.view, self.modal);
        state::OVERLAY_MODE.store(overlay, Ordering::Relaxed);
        state::ADMIN_MODE.store(self.is_admin_session, Ordering::Relaxed);
        crate::platform::keyboard::set_enabled(state::hook_should_be_enabled(
            self.view,
            self.modal,
            self.is_afk,
        ));

        let Some(h) = wm::hwnd(window) else { return };

        let mon = wm::work_area_rect(h).or_else(|| wm::monitor_rect(h));
        let mon_rect = mon.map(|m| (m.left, m.top, m.right, m.bottom));
        if mon_rect.is_some() && self.applied_monitor_rect != mon_rect {
            wm::trace(format!(
                "display resolution changed: {:?} -> {:?}",
                self.applied_monitor_rect, mon_rect
            ));
            self.applied_monitor_rect = mon_rect;
            self.applied_mode = None;
            self.saved_rect = None;
        }

        let member = self.session.as_ref().is_some_and(|s| s.is_member);
        let mode = (overlay, fullscreen_modal, self.overlay_tab, member);
        if self.applied_mode == Some(mode) {
            return;
        }
        let shape = crate::state::shape_changed(self.applied_mode, overlay);
        self.applied_mode = Some(mode);
        wm::strip_frame(h);

        let rect = if overlay && !fullscreen_modal {
            wm::set_taskbar_visibility(true);
            self.saved_rect.take().or_else(|| {
                let m = wm::work_area_rect(h).or_else(|| wm::monitor_rect(h))?;
                let g = overlay_geometry(((m.right - m.left) as f32, (m.bottom - m.top) as f32));
                let m8 = g.margin as i32;
                let hh = g.height + overlay_card_mod::extra_height(self.overlay_tab, g, member);
                Some((
                    m.right - g.width as i32 - m8,
                    m.top + m8,
                    m.right - m8,
                    m.top + m8 + hh.ceil() as i32,
                ))
            })
        } else {
            if overlay {
                if self.saved_rect.is_none() {
                    self.saved_rect =
                        wm::window_rect(h).map(|r| (r.left, r.top, r.right, r.bottom));
                }
            } else if cfg!(not(debug_assertions)) && !crate::dev_safe() {
                // shortcut: dev builds keep the desktop taskbar, production hides it, restore on drop
                if self.taskbar_guard.is_none() {
                    self.taskbar_guard = Some(wm::TaskbarGuard);
                }
                wm::set_taskbar_visibility(false);
            }
            // Kiosk selalu memakai monitor_rect penuh (rcMonitor) agar menutupi seluruh layar termasuk area taskbar.
            wm::monitor_rect(h).map(|r| (r.left, r.top, r.right, r.bottom))
        };

        let hide_first =
            crate::state::hides_for_transition(shape, self.modal_hold, self.hold_resized);
        self.hold_resized = true;
        if let Some((l, t, r, b)) = rect {
            let w = r - l;
            let height = b - t;
            if hide_first {
                // Kartu disembunyikan dulu, resize terjadi tanpa jendela terlihat,
                // lalu tampil lagi sebagai layar hitam penuh.
                wm::hide(h);
            }
            const GPUI_BORDER_OFFSET: (f32, f32) = (16.0, 8.0);
            let vp_w = if overlay && !fullscreen_modal {
                w as f32
            } else {
                w as f32 - GPUI_BORDER_OFFSET.0
            };
            let vp_h = if overlay && !fullscreen_modal {
                height as f32
            } else {
                height as f32 - GPUI_BORDER_OFFSET.1
            };
            window.resize(gpui_kit::Size::new(px(vp_w), px(vp_h)));
            wm::place(h, l, t, w, height);
            self.applied_rect = Some((l, t, r, b));
            self.viewport_wait = 30;
            self.vp_guard = hide_first;
            // gpui menerapkan resize secara async; place ulang di frame berikutnya
            // supaya jendela tidak sempat tampil dengan ukuran lama.
            let raw = h.0 as isize;
            window.on_next_frame(move |_, _| {
                wm::place(wm::handle(raw), l, t, w, height);
                wm::flush();
            });
            // DWM di mesin tanpa GPU mengabaikan perubahan yang tidak terlihat
            // "berubah"; geser tinggi 1 px lalu kembalikan agar surface baru dipakai.
            Self::nudge(window, h.0 as isize, (l, t, w, height), 1);
            wm::focus(h);
            wm::flush();
            if hide_first {
                // Jendela baru ditampilkan setelah gpui melukis viewport baru;
                // kalau tidak, frame kartu lama sempat terlihat di pojok kiri.
                let revealed =
                    Self::reveal_after_layout(window, raw, (w as f32, height as f32), 4);
                if revealed {
                    self.viewport_wait = 0;
                    self.vp_guard = false;
                }
                cx.spawn(async move |this, cx| {
                    cx.background_executor()
                        .timer(std::time::Duration::from_millis(200))
                        .await;
                    if wm::reveal_hidden() {
                        wm::flush();
                    }
                    let _ = this.update(cx, |app, cx| {
                        app.viewport_wait = 0;
                        app.vp_guard = false;
                        cx.notify();
                    });
                })
                .detach();
            }
            wm::trace(format!(
                "transition mode={overlay}/{fullscreen_modal} asked={w}x{height} at=({l},{t}) real={:?} viewport={:?}",
                wm::window_rect(h),
                window.viewport_size()
            ));
            cx.notify();
            window.refresh();
        }
    }
}
