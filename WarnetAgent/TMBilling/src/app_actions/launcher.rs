use crate::state::TmApp;
use gpui_kit::prelude::*;

impl TmApp {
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
}
