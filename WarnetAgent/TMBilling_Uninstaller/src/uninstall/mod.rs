mod files;
mod processes;
mod self_delete;
mod stop_tokens;

use std::thread;
use std::time::Duration;

const CREATE_NO_WINDOW: u32 = 0x08000000;

// Eksekusi proses penghapusan billing secara aman dan permanen
pub(crate) fn execute_uninstall(plain_password: &str) {
    stop_tokens::write_stop_tokens(plain_password);
    thread::sleep(Duration::from_millis(2500));
    processes::kill_leftover_processes();
    thread::sleep(Duration::from_millis(1500));
    processes::remove_registry_entries();
    files::delete_known_files();
    files::clean_install_dirs();
    files::clean_temp_cache();
    files::remove_startup_shortcuts();
    self_delete::finish_uninstall();
}
