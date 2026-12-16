use super::super::*;

pub(crate) fn execute_windows_taskkill(process_name: &str) {
    let name_clean = process_name.trim();
    if name_clean.is_empty() {
        return;
    }

    log_debug(&format!("Mengeksekusi Windows taskkill: '{}'", name_clean));

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;

        let target_exe = if name_clean.to_lowercase().ends_with(".exe") {
            name_clean.to_string()
        } else {
            format!("{}.exe", name_clean)
        };

        let _ = std::process::Command::new("taskkill")
            .args(["/f", "/im", &target_exe])
            .creation_flags(0x08000000) // CREATE_NO_WINDOW
            .spawn();

        if target_exe != name_clean {
            let _ = std::process::Command::new("taskkill")
                .args(["/f", "/im", name_clean])
                .creation_flags(0x08000000) // CREATE_NO_WINDOW
                .spawn();
        }
    }
}

pub(crate) fn poll_and_execute_fast_commands(server_base_url: &str, api_key: &str) {
    let (ip_address, mac_address) = get_active_ip_and_mac();
    let poll_url = format!(
        "{}/api/v1/public/client/fast_poll",
        server_base_url.trim_end_matches('/')
    );
    let poll_payload = json!({
        "ip_address": ip_address,
        "mac_address": mac_address
    });
    let resp = ureq::post(&poll_url)
        .set("X-Client-Key", api_key)
        .send_json(poll_payload);
    if let Ok(response) = resp {
        #[derive(serde::Deserialize)]
        struct FastPollResponse {
            #[serde(rename = "success")]
            _success: bool,
            command: Option<serde_json::Value>,
        }
        if let Ok(res_data) = response.into_json::<FastPollResponse>() {
            if let Some(cmd_val) = res_data.command {
                if let Some(cmd_str) = cmd_val.as_str() {
                    if cmd_str == "vnc_stop" {
                        println!("Menerima perintah VNC STOP...");
                        stop_tightvnc_portable();
                        let vnc_stopped_url = format!(
                            "{}/api/v1/public/client/vnc_stopped",
                            server_base_url.trim_end_matches('/')
                        );
                        let _ = ureq::post(&vnc_stopped_url)
                            .set("X-Client-Key", api_key)
                            .send_json(json!({
                                "ip_address": ip_address,
                                "mac_address": mac_address,
                                "ready": false
                            }));
                    } else if cmd_str == "refresh_processes" {
                        log_debug("Menerima perintah on-demand REFRESH PROCESSES...");
                        send_telemetry_snapshot(server_base_url, api_key);
                    } else if cmd_str.starts_with("kill:") {
                        let process_name = cmd_str.trim_start_matches("kill:").trim().to_string();
                        log_debug(&format!(
                            "Menerima perintah on-demand KILL PROCESS: {}",
                            process_name
                        ));
                        execute_windows_taskkill(&process_name);
                        thread::sleep(Duration::from_millis(500));
                        send_telemetry_snapshot(server_base_url, api_key);
                    }
                } else if let Some(cmd_obj) = cmd_val.as_object() {
                    if let Some(type_val) = cmd_obj.get("type").and_then(|v| v.as_str()) {
                        if type_val == "vnc_start" {
                            let password = cmd_obj
                                .get("vnc_password")
                                .and_then(|v| v.as_str())
                                .unwrap_or("");
                            log_debug("Menerima perintah VNC START...");

                            let mut error_msg = None;
                            if find_tvnserver_path().is_none() {
                                error_msg = Some("tvnserver.exe tidak ditemukan di folder C:\\TMBilling\\TightVNC atau folder aplikasi.");
                            } else {
                                let started = start_tightvnc_portable(password);
                                if !started {
                                    error_msg = Some("Gagal mengaktifkan tvnserver.exe atau port 5900 diblokir oleh proses lain.");
                                }
                            }

                            let vnc_ready_url = format!(
                                "{}/api/v1/public/client/vnc_ready",
                                server_base_url.trim_end_matches('/')
                            );
                            if let Some(err) = error_msg {
                                log_debug(&format!("Gagal memulai VNC: {}", err));
                                let post_res = ureq::post(&vnc_ready_url)
                                    .set("X-Client-Key", api_key)
                                    .send_json(json!({
                                        "ip_address": ip_address,
                                        "mac_address": mac_address,
                                        "ready": false,
                                        "error": err
                                    }));
                                log_debug(&format!(
                                    "Mengirim callback ready=false, hasil: {:?}",
                                    post_res
                                ));
                            } else {
                                log_debug("VNC server berhasil dijalankan!");
                                let post_res = ureq::post(&vnc_ready_url)
                                    .set("X-Client-Key", api_key)
                                    .send_json(json!({
                                        "ip_address": ip_address,
                                        "mac_address": mac_address,
                                        "ready": true
                                    }));
                                log_debug(&format!(
                                    "Mengirim callback ready=true, hasil: {:?}",
                                    post_res
                                ));
                            }
                        }
                    }
                }
            }
        }
    }
}
