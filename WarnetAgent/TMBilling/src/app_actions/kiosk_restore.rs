use crate::platform::window_manager as wm;
use crate::state::TmApp;
use gpui_kit::prelude::*;

impl TmApp {
    pub(crate) fn restore_kiosk_if_pending(&mut self, cx: &mut Context<Self>) {
        if !self.restore_kiosk_pending {
            return;
        }
        self.restore_kiosk_pending = false;
        wm::kiosk_restore::restore_kiosk_now();
        self.applied_mode = None;
        self.saved_rect = None;
        self.modal_hold = false;
        self.hold_resized = true;
        cx.notify();
        for delay in [250u64, 600, 1200] {
            cx.spawn(async move |this, cx| {
                cx.background_executor()
                    .timer(std::time::Duration::from_millis(delay))
                    .await;
                let _ = this.update(cx, |app, cx| {
                    if app.session.is_none() && !app.is_afk {
                        wm::kiosk_restore::force_topmost();
                        cx.notify();
                    }
                });
            })
            .detach();
        }
    }
}
