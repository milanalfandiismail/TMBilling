use super::app_actions::{afk_actions, kiosk_actions, overlay_actions};
use crate::platform::window::overlay_geometry;
use crate::platform::window_manager as wm;
use crate::state::{self, TmApp};
use crate::theme::TM;
use crate::ui::kiosk::header::header;
use crate::ui::kiosk::{info, login};
use crate::ui::overlay::card as overlay_card_mod;
use gpui_kit::prelude::*;
use gpui_kit::*;

impl TmApp {
    /// Modal yang harus digambar di atas layar kiosk (Admin, Power, AFK, Logout).
    fn modal_frames(&self, cx: &mut Context<Self>) -> Vec<AnyElement> {
        let actions = overlay_actions(cx);
        crate::ui::overlay::modals::render(self, &actions)
            .into_iter()
            .collect()
    }
}

impl Render for TmApp {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        self.frames += 1;
        if self.frames.is_multiple_of(10) {
            wm::trace(format!(
                "render #{} viewport={:?} target={:?}",
                self.frames,
                window.viewport_size(),
                self.repaint_target
            ));
        }
        if !self.close_hooked {
            self.close_hooked = true;
            window.on_window_should_close(cx, |window, _cx| {
                use std::sync::atomic::Ordering;
                if state::close_action(state::OVERLAY_MODE.load(Ordering::Relaxed))
                    == state::CloseAction::Minimize
                {
                    if let Some(h) = crate::platform::window_manager::hwnd(window) {
                        crate::platform::window_manager::minimize_to_tray(h);
                    }
                }
                // kiosk tidak boleh bisa ditutup: permintaan close selalu ditolak
                false
            });
        }

        let handle = self.focus.get_or_insert_with(|| cx.focus_handle()).clone();
        let actions = kiosk_actions(cx);
        window.focus(&handle, cx);
        self.sync_window(window, cx);
        // gpui memakai viewport lama beberapa frame setelah jendela diubah;
        // selagi itu jangan lukis isi supaya tidak muncul di pojok kiri.
        if let Some((l, t, r, b)) = self.applied_rect {
            let vp = window.viewport_size();
            let stale = (vp.width.as_f32() - (r - l) as f32).abs() > 2.0
                || (vp.height.as_f32() - (b - t) as f32).abs() > 2.0;
            // Hanya transisi bentuk/modal: perubahan tinggi tab tidak perlu
            // ditahan hitam karena isi lama masih ukuran kartu yang sama.
            if stale && self.viewport_wait > 0 && self.vp_guard {
                self.viewport_wait -= 1;
                window.refresh();
                cx.notify();
                return div().size_full().relative().bg(TM.bg);
            }
            self.viewport_wait = 0;
        }
        let compact = window.viewport_size().width < px(1400.0);
        let title = self
            .cfg
            .as_ref()
            .and_then(|c| c.title.clone())
            .unwrap_or_else(|| "TMBilling".to_string());
        let pc = self.pc_kode.clone();
        if self.session.is_none() {
            return div()
                .size_full()
                .relative()
                .bg(TM.bg)
                .px(px(if compact { 20.0 } else { 32.0 }))
                .pt(px(if compact { 20.0 } else { 30.0 }))
                .flex()
                .flex_col()
                .gap(px(0.0))
                .track_focus(&handle)
                .capture_key_down(cx.listener(Self::on_key))
                .child(header(&title, &pc, self.shutdown_secs, compact, &actions))
                .child({
                    let stack = if compact {
                        div().flex().flex_col().gap(px(0.0))
                    } else {
                        div().flex().flex_row().gap(px(48.0))
                    };
                    stack
                        .w_full()
                        .mt(px(if compact { 12.0 } else { 206.0 }))
                        .child(login::screen(self, compact, &actions))
                        .child(info::screen(self, compact, &actions))
                })
                .children(self.modal_frames(cx));
        }
        if self.is_afk && !self.modal_hold {
            return div()
                .size_full()
                .relative()
                .bg(TM.bg)
                .track_focus(&handle)
                .capture_key_down(cx.listener(Self::on_key))
                .child(crate::ui::kiosk::afk::screen(self, &afk_actions(cx)));
        }
        if self.modal_hold {
            return div()
                .size_full()
                .relative()
                .bg(TM.bg)
                .track_focus(&handle)
                .capture_key_down(cx.listener(Self::on_key));
        }
        let vp = window.viewport_size();
        let viewport = (f32::from(vp.width), f32::from(vp.height));
        // The window itself is the card here, so the monitor is what decides the size tier.
        let geom = wm::hwnd(window)
            .and_then(|h| wm::work_area_rect(h).or_else(|| wm::monitor_rect(h)))
            .map(|m| overlay_geometry(((m.right - m.left) as f32, (m.bottom - m.top) as f32)))
            .unwrap_or_else(|| overlay_geometry(viewport));
        let actions_ov = overlay_actions(cx);
        let modal = crate::ui::overlay::modals::render(self, &actions_ov);
        div()
            .size_full()
            .relative()
            .flex()
            .items_start()
            .justify_start()
            .track_focus(&handle)
            .capture_key_down(cx.listener(Self::on_key))
            .child(overlay_card_mod::card(self, geom, &actions_ov))
            .children(modal)
    }
}
