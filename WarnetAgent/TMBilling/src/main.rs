#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#[allow(dead_code)]
mod api;
mod app;
mod audio;
mod gallery;
mod platform;
mod polling;
mod poster_cache;
mod qris_cache;
mod state;
mod theme;
mod ui;
#[allow(dead_code)]
mod update;

#[path = "main/demo.rs"]
mod demo;
#[path = "main/options.rs"]
mod options;

pub use options::dev_safe;
use options::window_options;

use gpui_kit::{App, AppContext, Context};

fn main() {
    // Helper swap exe: jalan sebelum cek keamanan karena berkasnya bernama TMBilling.update.exe.
    if let Some((new, exe)) = update::apply_args() {
        match update::apply(&new, &exe) {
            Ok(()) => std::process::exit(0),
            Err(e) => {
                update::catat(&format!("[update] {e}"));
                std::process::exit(2);
            }
        }
    }

    #[cfg(not(debug_assertions))]
    {
        use platform::security;
        if let Err(e) = security::verify_process_name("TMBilling.exe") {
            eprintln!("[SECURITY] {e}");
            update::catat(&format!("[SECURITY] {e}"));
            std::process::exit(1);
        }
        if let Err(e) = security::verify_file_integrity() {
            eprintln!("[SECURITY] {e}");
            eprintln!("[SECURITY] Please reinstall TMBilling Client");
            update::catat(&format!("[SECURITY] {e}"));
            std::process::exit(1);
        }
        if let Ok(lock) = security::lock_executable_file() {
            let _ = security::FILE_LOCK.set(lock);
        }
    }

    // Second launch just focuses the window of the running client.
    let _instance = match platform::single_instance::acquire("TMBilling") {
        Some(guard) => guard,
        None => return,
    };
    if !dev_safe() {
        platform::keyboard::init();
        platform::watchdog::ensure_running();
    }

    let gallery = std::env::args().any(|a| a == "--gallery");
    let overlay = std::env::args().any(|a| a == "--overlay");
    gpui_kit::application().run(move |cx: &mut App| {
        gpui_kit::init(cx);
        if gallery {
            gpui_kit::open_window(window_options(), cx, |_, cx| {
                cx.new(|cx: &mut Context<gallery::Gallery>| gallery::Gallery::new(cx))
            })
            .expect("failed to open window");
        } else {
            gpui_kit::open_window(window_options(), cx, |_, cx| {
                cx.new(|cx: &mut Context<state::TmApp>| demo::build_app(cx, overlay))
            })
            .expect("failed to open window");
        }
        platform::tray::install();
    });
    platform::keyboard::cleanup();
}
