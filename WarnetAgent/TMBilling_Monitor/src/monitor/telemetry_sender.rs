use super::super::*;

pub(crate) fn send_telemetry_snapshot(server_base_url: &str, api_key: &str) -> Option<u64> {
    if server_base_url.is_empty() {
        return None;
    }

    let (ip_address, mac_address, nic_speed) = get_active_network_telemetry();
    let (cpu_temp, gpu_temp, mobo_cache, cpu_cache, gpu_cache) =
        read_cached_temperature_and_specs();

    let mut cpu_usage = 0.0f32;
    let mut total_ram = "Unknown".to_string();
    let mut process_list = Vec::new();

    if let Ok(mut sys) = SYSTEM_MONITOR.lock() {
        sys.refresh_cpu_usage();
        sys.refresh_processes();

        cpu_usage = sys.global_cpu_info().cpu_usage();
        total_ram = format!(
            "{:.2} GB",
            sys.total_memory() as f64 / 1024.0 / 1024.0 / 1024.0
        );

        for process in sys.processes().values() {
            let memory_bytes = process.memory();
            if memory_bytes > 10_485_760 {
                // 10 MB
                process_list.push(json!({
                    "Name": process.name().to_string(),
                    "Title": format!("Mem: {} MB", memory_bytes / 1024 / 1024)
                }));
            }
        }
    }

    let (final_mobo, final_cpu, final_gpu) =
        get_effective_hardware_specs(mobo_cache, cpu_cache, gpu_cache);
    let serials = &*STATIC_SERIALS;

    let payload = json!({
        "IpAddress": ip_address,
        "MacAddress": mac_address,
        "CpuUsage": cpu_usage,
        "CpuTemp": cpu_temp,
        "GpuTemp": gpu_temp,
        "TotalRam": total_ram,
        "NicSpeed": nic_speed,
        "Motherboard": final_mobo,
        "CpuName": final_cpu,
        "GpuName": final_gpu,
        "ActiveWindow": get_active_window_title(),
        "ProcessList": process_list,
        "HardwareSerials": {
            "MotherboardSerial": serials.motherboard_serial,
            "CpuId": serials.cpu_id,
            "GpuPnpId": serials.gpu_pnp_id,
            "RamSerials": serials.ram_serials,
            "DiskSerials": serials.disk_serials
        }
    });

    let server_url = format!(
        "{}/api/v1/public/monitor",
        server_base_url.trim_end_matches('/')
    );
    let resp = ureq::post(&server_url)
        .set("X-Client-Key", api_key)
        .send_json(payload);

    match resp {
        Ok(response) => {
            log_debug(&format!(
                "Telemetry snapshot terkirim ke server! IP: {}, MAC: {}, Speed: {}",
                ip_address, mac_address, nic_speed
            ));
            if let Ok(data) = response.into_json::<TelemetryResponse>() {
                return data.polling_interval;
            }
            None
        }
        Err(e) => {
            log_debug(&format!("Gagal kirim telemetry snapshot: {}", e));
            None
        }
    }
}
