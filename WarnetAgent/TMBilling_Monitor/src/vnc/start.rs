use super::super::*;
use super::debug::log_debug;
use super::net::{find_tvnserver_path, get_process_listening_on_port, is_port_open_local};
use super::registry::{stop_tightvnc_portable, write_vnc_password_to_registry};

pub(crate) fn start_tightvnc_portable(password: &str) -> bool {
    log_debug("Menjalankan start_tightvnc_portable...");
    log_debug(&format!(
        "Proses awal yang menggunakan port 5900: {:?}",
        get_process_listening_on_port(5900)
    ));

    // Selalu pastikan tvnserver.exe lama dihentikan agar port 5900 bebas & password baru dimuat!
    stop_tightvnc_portable();
    thread::sleep(Duration::from_millis(500));
    log_debug(&format!(
        "Proses setelah pembersihan port 5900: {:?}",
        get_process_listening_on_port(5900)
    ));

    let _ = write_vnc_password_to_registry(password);
    if let Some(tvn_path) = find_tvnserver_path() {
        log_debug(&format!("Ditemukan tvnserver.exe di path: {:?}", tvn_path));
        let mut tvn_dir = tvn_path.clone();
        tvn_dir.pop();
        let spawn_res = Command::new(&tvn_path)
            .arg("-run")
            .current_dir(&tvn_dir)
            .creation_flags(0x00000008) // DETACHED_PROCESS
            .spawn();

        match spawn_res {
            Ok(_) => log_debug("Berhasil men-spawn tvnserver.exe -run"),
            Err(e) => log_debug(&format!("Gagal men-spawn tvnserver.exe: {:?}", e)),
        }

        for i in 1..=12 {
            thread::sleep(Duration::from_millis(500));
            let open = is_port_open_local(5900);
            log_debug(&format!("Percobaan ke-{}, port 5900 terbuka? {}", i, open));
            if open {
                log_debug(&format!(
                    "Proses yang menduduki port 5900 saat ini: {:?}",
                    get_process_listening_on_port(5900)
                ));
                if let Ok(mut active) = VNC_ACTIVE.lock() {
                    *active = true;
                }
                if let Ok(mut last_active) = VNC_LAST_ACTIVE.lock() {
                    *last_active = Instant::now();
                }
                return true;
            }
        }
    } else {
        log_debug("tvnserver.exe tidak ditemukan oleh find_tvnserver_path!");
    }
    log_debug("Gagal mengaktifkan VNC: port 5900 tidak kunjung terbuka.");
    false
}
