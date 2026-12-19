use crate::platform::window_manager as wm;
use crate::state::TmApp;
use gpui_kit::*;

impl TmApp {
    /// Satu langkah nudge: tempatkan 1 px lebih tinggi, lalu kembalikan di frame
    /// berikutnya. Tanpa ini jendela di VM menampilkan isi lama sampai Alt+Tab.
    pub(super) fn nudge(window: &mut Window, raw: isize, rect: (i32, i32, i32, i32), step: u8) {
        let (l, t, w, h) = rect;
        if step == 0 {
            wm::place(wm::handle(raw), l, t, w, h);
            return;
        }
        wm::place(wm::handle(raw), l, t, w, h + 1);
        window.on_next_frame(move |window, _| Self::nudge(window, raw, rect, step - 1));
        window.refresh();
    }

    /// Tampilkan jendela hanya ketika viewport gpui sudah sama dengan ukuran
    /// baru, supaya frame kartu lama tidak sempat tampil di pojok kiri.
    pub(super) fn reveal_after_layout(
        window: &mut Window,
        raw: isize,
        target: (f32, f32),
        tries: u8,
    ) -> bool {
        let vp = window.viewport_size();
        let fits = (vp.width.as_f32() - target.0).abs() <= 2.0
            && (vp.height.as_f32() - target.1).abs() <= 2.0;
        if wm::is_minimized() {
            return false;
        }
        if fits || tries == 0 {
            let h = wm::handle(raw);
            wm::reveal(h);
            wm::focus(h);
            wm::flush();
            return true;
        }
        window.on_next_frame(move |window, _| {
            Self::reveal_after_layout(window, raw, target, tries - 1);
        });
        false
    }
}
