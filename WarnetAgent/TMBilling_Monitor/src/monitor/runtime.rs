use super::super::*;

pub(crate) fn run() {
    #[cfg(not(debug_assertions))]
    if verify_file_integrity().is_err() {
        std::process::exit(1);
    }
    log_debug("=========================================");
    log_debug("=== TMBilling Monitor Starting Up... ===");
    log_debug(&format!("Current exe: {:?}", std::env::current_exe()));

    // ========== FILE LOCK ==========
    #[cfg(not(debug_assertions))]
    {
        if let Ok(lock) = lock_executable_file() {
            let _ = FILE_LOCK.set(lock);
        }
    }

    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        let _ = std::env::set_current_dir(&exe_dir);
    }

    let _my_lock = acquire_self_lock("tmmonitor.lock");
    if _my_lock.is_none() {
        log_debug("STARTUP ABORTED: Instance lain sedang berjalan (tmmonitor.lock terkunci).");
        return;
    }
    log_debug("Single-instance lock (tmmonitor.lock) berhasil didapatkan.");

    // Bersihkan file runtime sementara dari sesi/mesin sebelumnya agar tidak terbaca salah
    cleanup_runtime_temp_files();

    extract_embedded_files();
    ensure_hardware_helper_daemon();
    wait_for_hardware_temp_ready(3);
    stop_tightvnc_portable();

    // Inisialisasi cached specs & serials di awal saat startup
    let _ = &*CACHED_SPECS;
    let _ = &*STATIC_SERIALS;

    // AUTO-BOOTSTRAP: Cek apakah MGCTM.exe sudah berjalan di awal startup.
    {
        let mut startup_sys = sysinfo::System::new();
        startup_sys.refresh_processes();
        let is_mgctm_active = startup_sys.processes().values().any(|val| {
            let name = val.name().to_lowercase();
            name == "mgctm.exe" || name == "mgctm"
        });
        if !is_mgctm_active && !check_stop_token_monitor() {
            let mut mgctm_path = std::env::current_exe().unwrap_or_default();
            mgctm_path.set_file_name("MGCTM.exe");
            let _ = Command::new(mgctm_path)
                .creation_flags(0x08000000) // CREATE_NO_WINDOW
                .spawn();
        }
    }

    // Spawn thread siluman khusus untuk menjaga MGCTM.exe (Master Guardian)
    thread::spawn(|| {
        use std::os::windows::process::CommandExt;
        use sysinfo::System;

        thread::sleep(Duration::from_secs(10));

        let mut sys = System::new();
        loop {
            sys.refresh_processes();
            let is_mgctm_running = sys.processes().values().any(|val| {
                let name = val.name().to_lowercase();
                name == "mgctm.exe" || name == "mgctm"
            });

            if !is_mgctm_running {
                if !check_stop_token_monitor() {
                    // Jika MGCTM mati secara tidak sah -> Langsung FORCE RESTART!
                    let _ = Command::new("shutdown")
                        .args(["/r", "/t", "0", "/f"])
                        .creation_flags(0x08000000) // CREATE_NO_WINDOW
                        .spawn();
                }
            }
            // Seragam: Thread penjaga mengecek keaktifan MGCTM setiap 5 detik!
            thread::sleep(Duration::from_secs(5));
        }
    });

    // Thread mandiri untuk polling perintah remote & kontrol cepat setiap 2 detik
    thread::spawn(move || loop {
        let (server_base_url, api_key, _, _) = get_cached_config();
        if !server_base_url.is_empty() {
            poll_and_execute_fast_commands(&server_base_url, &api_key);
        }
        thread::sleep(Duration::from_secs(2));
    });

    let mut telemetry_interval_secs: u64 = 1;
    update_hardware_helper_interval(1);
    println!("TMBilling Monitor AKTIF (Dynamic Interval & 1-Second Fallback Guard)...");

    loop {
        // 1. Ambil konfigurasi dari in-memory cache
        let (server_base_url, api_key, _em_user, _em_token) = get_cached_config();

        // 2. Kirim telemetry (dengan interval dinamis dari server & fallback 1 detik)
        if let Some(interval) = send_telemetry_snapshot(&server_base_url, &api_key) {
            if interval >= 1 && interval <= 60 {
                telemetry_interval_secs = interval;
                update_hardware_helper_interval(interval);
            }
        } else {
            // Fallback ke 1 detik saat server offline atau respon gagal
            telemetry_interval_secs = 1;
            update_hardware_helper_interval(1);
        }

        // 3. VNC Active & Inactivity Timeout Check
        let mut should_stop_vnc = false;
        if let Ok(active) = VNC_ACTIVE.lock() {
            if *active {
                if !is_port_open_local(5900) {
                    log_debug("VNC port 5900 closed unexpectedly. Marking active=false and cleaning up registry.");
                    should_stop_vnc = true;
                } else if has_active_vnc_connections(5900) {
                    if let Ok(mut last_active) = VNC_LAST_ACTIVE.lock() {
                        *last_active = Instant::now();
                    }
                } else {
                    if let Ok(last_active) = VNC_LAST_ACTIVE.lock() {
                        if last_active.elapsed() > Duration::from_secs(180) {
                            log_debug("VNC Inactivity timeout: tidak ada koneksi aktif selama 3 menit. Menghentikan VNC...");
                            should_stop_vnc = true;
                        }
                    }
                }
            }
        }

        if should_stop_vnc {
            stop_tightvnc_portable();
            if let Ok(mut active) = VNC_ACTIVE.lock() {
                *active = false;
            }
        }

        // Ticks setiap interval dinamis (1s - 60s dengan fallback 1s)
        thread::sleep(Duration::from_secs(telemetry_interval_secs));
    }
}
