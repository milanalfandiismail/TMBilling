use super::super::*;

pub(crate) fn cleanup_runtime_temp_files() {
    let _ = fs::remove_file("hardware_temp.json");
    let _ = fs::remove_file("hardware_temp.json.tmp");
    let _ = fs::remove_file("hardware_interval.txt");
}

pub(crate) fn wait_for_hardware_temp_ready(max_wait_secs: u64) {
    let start = Instant::now();
    while start.elapsed() < Duration::from_secs(max_wait_secs) {
        if Path::new("hardware_temp.json").exists() {
            let (_, _, m, c, g) = read_cached_temperature_and_specs();
            if g.is_some() || c.is_some() || m.is_some() {
                let _ = get_effective_hardware_specs(m, c, g);
                log_debug("hardware_temp.json siap dari HardwareHelper.exe.");
                break;
            }
        }
        thread::sleep(Duration::from_millis(200));
    }
}

pub(crate) fn get_effective_hardware_specs(
    mobo_cache: Option<String>,
    cpu_cache: Option<String>,
    gpu_cache: Option<String>,
) -> (String, String, String) {
    if let Ok(mut guard) = CACHED_SPECS.write() {
        if let Some(m) = mobo_cache {
            let trimmed = m.trim();
            if !trimmed.is_empty() && trimmed != "Unknown" {
                guard.motherboard = trimmed.to_string();
            }
        }
        if let Some(c) = cpu_cache {
            let trimmed = c.trim();
            if !trimmed.is_empty() && trimmed != "Unknown" {
                guard.cpu_name = trimmed.to_string();
            }
        }
        if let Some(g) = gpu_cache {
            let trimmed = g.trim();
            if !trimmed.is_empty() && trimmed != "Unknown" && !is_generic_display_adapter(trimmed) {
                guard.gpu_name = trimmed.to_string();
            }
        }

        return (
            guard.motherboard.clone(),
            guard.cpu_name.clone(),
            guard.gpu_name.clone(),
        );
    }

    (
        mobo_cache.unwrap_or_else(|| "Unknown".to_string()),
        cpu_cache.unwrap_or_else(|| "Unknown".to_string()),
        gpu_cache.unwrap_or_else(|| "Unknown".to_string()),
    )
}

pub(crate) fn extract_embedded_files() {
    let _ = fs::write("HardwareHelper.exe", HARDWARE_HELPER_BYTES);
    if !Path::new("LibreHardwareMonitorLib.dll").exists() {
        let _ = fs::write("LibreHardwareMonitorLib.dll", LIBRE_DLL_BYTES);
    }
    if !Path::new("HidSharp.dll").exists() {
        let _ = fs::write("HidSharp.dll", HID_DLL_BYTES);
    }
}

pub(crate) fn update_hardware_helper_interval(interval_secs: u64) {
    use std::sync::atomic::{AtomicU64, Ordering};
    static LAST_WRITTEN_INTERVAL: AtomicU64 = AtomicU64::new(0);

    if LAST_WRITTEN_INTERVAL.swap(interval_secs, Ordering::Relaxed) != interval_secs {
        let _ = fs::write("hardware_interval.txt", interval_secs.to_string());
    }
}
