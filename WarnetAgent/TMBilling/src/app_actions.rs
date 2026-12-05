use std::rc::Rc;

use crate::api::client::{to_sha256_hash, ApiClient};
use crate::polling::{self, AppEvent};
use crate::state::{self, Alert, LoginField, PowerAction, TmApp, Modal};
use crate::theme::TM;
use crate::ui::kiosk::header::header;
use crate::ui::kiosk::{info, login, KioskActions};
use crate::ui::overlay::card as overlay_card_mod;
use crate::ui::overlay::{ModalFn, ActFn, OverlayActions, TabFn, ToolFn, ToolId};
use crate::platform::window::overlay_geometry;
use crate::platform::window_manager as wm;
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
        focus_admin: Rc::new(move |field: crate::state::LoginField, _w: &mut Window, cx: &mut App| {
            admin_focus_me.update(cx, |app, cx| {
                app.login.admin_field = field;
                cx.notify();
            });
        }) as crate::ui::overlay::FocusFn,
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
        launcher_launch: Rc::new(move |exe: String, args: Option<String>, _w: &mut Window, cx: &mut App| {
            launcher_launch_me.update(cx, |app, cx| {
                app.launch_game(&exe, args.as_deref(), cx);
            });
        }) as crate::ui::overlay::LaunchFn,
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

    /// Buka modal lewat satu pintu: modal fullscreen memegang layar hitam 500 ms.
    fn show_modal(&mut self, modal: Modal, cx: &mut Context<Self>) {
        self.modal = Some(modal);
        let hold = crate::state::hold_fullscreen_modal(self.view, modal);
        self.hold_resized = !hold;
        if hold {
            self.hold_screen(cx);
        }
    }

    fn run_tool(&mut self, tool: ToolId, cx: &mut Context<Self>) {
        if tool == ToolId::Lock {
            self.lock_afk(cx);
            return;
        }
        if tool == ToolId::Menu {
            self.menu_page = 1;
            self.show_modal(Modal::Menu, cx);
            return;
        }
        if tool == ToolId::Paket {
            self.paket_page = 1;
            self.show_modal(Modal::Paket, cx);
            return;
        }
        if let Some((exe, args)) = crate::ui::overlay::tool_command(tool) {
            let _ = std::process::Command::new(exe).args(args).spawn();
        }
    }

    /// Jalankan biner TMGameLauncher.exe yang berada di folder yang sama dengan TMBilling.exe.
    pub fn open_game_launcher(&mut self, _cx: &mut Context<Self>) {
        if crate::platform::single_instance::focus_exe("TMGameLauncher.exe") {
            return;
        }

        let exe_path = std::env::current_exe()
            .ok()
            .and_then(|p| p.parent().map(|dir| dir.join("TMGameLauncher.exe")))
            .unwrap_or_else(|| std::path::PathBuf::from("TMGameLauncher.exe"));

        let _ = std::process::Command::new(exe_path).spawn();
    }

    pub fn launch_game(&mut self, exe: &str, args: Option<&str>, _cx: &mut Context<Self>) {
        let mut cmd = std::process::Command::new(exe);
        if let Some(parent) = std::path::Path::new(exe).parent() {
            cmd.current_dir(parent);
        }
        if let Some(a) = args {
            if !a.trim().is_empty() {
                cmd.args(a.split_whitespace());
            }
        }
        let _ = cmd.spawn();
    }

    /// Sama seperti Tauri: member langsung terkunci, guest memilih PIN dulu.
    fn lock_afk(&mut self, cx: &mut Context<Self>) {
        let member = self.session.as_ref().map(|s| s.is_member).unwrap_or(false);
        if !member {
            self.pin.clear();
            self.afk_error = None;
            self.show_modal(Modal::AfkPin, cx);
            return;
        }
        self.begin_afk_lock();
        // Sama seperti modal fullscreen: layar hitam 500 ms dulu, baru isinya.
        self.hold_screen(cx);
        let Some(client) = self.client.clone() else {
            cx.notify();
            return;
        };
        cx.spawn(async move |this, cx| {
            let (ip, mac) = polling::local_net().unwrap_or_default();
            let res = polling::http(async move { client.afk_lock(&ip, &mac, None).await }).await;
            let _ = this.update(cx, |app, cx| {
                if let Err(e) = res {
                    app.is_afk = false;
                    app.afk_pending = false;
                    app.afk_error = Some(action_error_text(&e));
                }
                cx.notify();
            });
        })
        .detach();
    }
    /// Satu langkah nudge: tempatkan 1 px lebih tinggi, lalu kembalikan di frame
    /// berikutnya. Tanpa ini jendela di VM menampilkan isi lama sampai Alt+Tab.
    fn nudge(window: &mut Window, raw: isize, rect: (i32, i32, i32, i32), step: u8) {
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
    fn reveal_after_layout(window: &mut Window, raw: isize, target: (f32, f32), tries: u8) {
        let vp = window.viewport_size();
        let fits = (vp.width.as_f32() - target.0).abs() <= 2.0
            && (vp.height.as_f32() - target.1).abs() <= 2.0;
        if wm::is_minimized() {
            return;
        }
        if fits || tries == 0 {
            let h = wm::handle(raw);
            wm::reveal(h);
            wm::focus(h);
            wm::flush();
            return;
        }
        window.on_next_frame(move |window, _| {
            Self::reveal_after_layout(window, raw, target, tries - 1);
        });
    }

    pub(super) fn sync_window(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        use std::sync::atomic::Ordering;
        let overlay = self.session.is_some() && !self.is_afk;
        let fullscreen_modal =
            self.is_afk || crate::state::modal_fullscreen(self.view, self.modal);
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
                    self.saved_rect = wm::window_rect(h).map(|r| (r.left, r.top, r.right, r.bottom));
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
            let vp_w = if overlay && !fullscreen_modal { w as f32 } else { w as f32 - GPUI_BORDER_OFFSET.0 };
            let vp_h = if overlay && !fullscreen_modal { height as f32 } else { height as f32 - GPUI_BORDER_OFFSET.1 };
            window.resize(gpui_kit::Size::new(
                px(vp_w),
                px(vp_h),
            ));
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
                Self::reveal_after_layout(window, raw, (w as f32, height as f32), 4);
                cx.spawn(async move |_this, cx| {
                    cx.background_executor()
                        .timer(std::time::Duration::from_millis(200))
                        .await;
                    if wm::reveal_hidden() {
                        wm::flush();
                    }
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

pub(super) fn afk_actions(cx: &mut Context<TmApp>) -> crate::ui::kiosk::afk::AfkActions {
    let submit_me = cx.entity();
    crate::ui::kiosk::afk::AfkActions {
        submit: Rc::new(move |_w: &mut Window, cx: &mut App| {
            submit_me.update(cx, |app, cx| app.submit_afk(cx));
        }),
    }
}

pub(super) fn action_error_text(err: &crate::api::client::ApiError) -> String {
    use crate::api::client::ApiError;
    match err {
        ApiError::Http { message, .. } if !message.is_empty() => message.clone(),
        ApiError::Network(_) => "Tidak bisa menghubungi server. Cek koneksi LAN.".into(),
        _ => "Gagal memproses permintaan. Coba lagi.".into(),
    }
}

pub(super) fn kiosk_actions(cx: &mut Context<TmApp>) -> KioskActions {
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
        power: Rc::new(move |action: Option<PowerAction>, _w: &mut Window, cx: &mut App| {
            power_me.update(cx, |app, cx| {
                app.modal = action.map(Modal::Power);
                cx.notify();
            });
        }),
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

