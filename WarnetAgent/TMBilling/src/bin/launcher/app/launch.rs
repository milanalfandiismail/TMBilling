use std::time::Duration;

use gpui_kit::prelude::*;

use super::{LauncherApp, LauncherModal};

impl LauncherApp {
    pub(crate) fn launch_game(
        &mut self,
        title: &str,
        exe: &str,
        args: Option<&str>,
        cx: &mut Context<Self>,
    ) {
        let exe_trimmed = exe.trim();
        if exe_trimmed.is_empty() {
            self.active_modal = Some(LauncherModal::Error {
                title: "Tidak Dapat Membuka Aplikasi".into(),
                message: format!(
                    "Path eksekusi untuk '{}' belum disetel di server billing.",
                    title
                ),
            });
            cx.notify();
            return;
        }

        let path = std::path::Path::new(exe_trimmed);
        if !path.exists() {
            self.active_modal = Some(LauncherModal::Error {
                title: "File Tidak Ditemukan".into(),
                message: format!(
                    "File executable untuk '{}' tidak ditemukan di path: '{}'. Pastikan aplikasi sudah terinstall.",
                    title, exe_trimmed
                ),
            });
            cx.notify();
            return;
        }

        let mut cmd = std::process::Command::new(exe_trimmed);
        if let Some(parent) = path.parent() {
            cmd.current_dir(parent);
        }
        if let Some(a) = args {
            if !a.trim().is_empty() {
                cmd.args(a.split_whitespace());
            }
        }

        match cmd.spawn() {
            Ok(_) => {
                self.modal_epoch += 1;
                let current_epoch = self.modal_epoch;
                self.active_modal = Some(LauncherModal::Launching {
                    name: title.to_string(),
                    tick: 0,
                });
                cx.notify();

                // Animasi visual progress bar 3.0 detik (30 tick x 100ms)
                cx.spawn(async move |this, cx| {
                    for t in 1..=30 {
                        cx.background_executor()
                            .timer(Duration::from_millis(100))
                            .await;
                        let cont = this
                            .update(cx, |app, cx| {
                                if app.modal_epoch == current_epoch {
                                    if let Some(LauncherModal::Launching { ref mut tick, .. }) =
                                        app.active_modal
                                    {
                                        *tick = t;
                                        cx.notify();
                                        return true;
                                    }
                                }
                                false
                            })
                            .unwrap_or(false);
                        if !cont {
                            return;
                        }
                    }

                    // Menutup modal otomatis setelah 3 detik
                    let _ = this.update(cx, |app, cx| {
                        if app.modal_epoch == current_epoch
                            && matches!(app.active_modal, Some(LauncherModal::Launching { .. }))
                        {
                            app.active_modal = None;
                            cx.notify();
                        }
                    });
                })
                .detach();
            }
            Err(e) => {
                self.active_modal = Some(LauncherModal::Error {
                    title: "Gagal Menjalankan Program".into(),
                    message: format!(
                        "Terjadi kesalahan sistem saat menjalankan '{}' ({}): {e}",
                        title, exe_trimmed
                    ),
                });
                cx.notify();
            }
        }
    }
}
