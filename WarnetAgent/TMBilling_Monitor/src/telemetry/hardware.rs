use super::*;

pub(crate) fn get_motherboard_serial() -> String {
    if let Ok(com) = COMLibrary::new() {
        if let Ok(con) = WMIConnection::with_namespace_path("ROOT\\CIMV2", com) {
            let query = "SELECT SerialNumber, Product, Manufacturer FROM Win32_BaseBoard";
            if let Ok(list) = con.raw_query::<BaseBoardInfo>(query) {
                if let Some(bb) = list.first() {
                    if let Some(sn) = &bb.SerialNumber {
                        let trimmed = sn.trim();
                        if !trimmed.is_empty()
                            && trimmed != "Unknown"
                            && trimmed != "Default string"
                            && trimmed != "None"
                        {
                            return trimmed.to_string();
                        }
                    }
                    let mfg = bb.Manufacturer.as_deref().unwrap_or("").trim();
                    let prod = bb.Product.as_deref().unwrap_or("").trim();
                    if !prod.is_empty() {
                        return format!("{} {}", mfg, prod).trim().to_string();
                    }
                }
            }
        }
    }
    "Unknown".to_string()
}

pub(crate) fn is_generic_display_adapter(name: &str) -> bool {
    let lower = name.to_lowercase();
    lower.contains("basic display")
        || lower.contains("standard vga")
        || lower.contains("microsoft basic")
        || lower.contains("remote desktop")
        || lower.contains("virtual display")
        || lower.contains("vbox")
        || lower.contains("vmware")
}

pub(crate) fn ensure_hardware_helper_daemon() {
    let helper_path = std::env::current_exe()
        .ok()
        .and_then(|mut p| {
            p.set_file_name("HardwareHelper.exe");
            Some(p)
        })
        .unwrap_or_else(|| std::path::PathBuf::from(".\\HardwareHelper.exe"));

    if helper_path.exists() {
        let _ = Command::new(&helper_path)
            .arg("--daemon")
            .creation_flags(0x08000000 | 0x00000008) // CREATE_NO_WINDOW | DETACHED_PROCESS
            .spawn();
    }
}

pub(crate) fn read_cached_temperature_and_specs(
) -> (f32, f32, Option<String>, Option<String>, Option<String>) {
    #[derive(Deserialize, Default)]
    struct TempData {
        #[serde(default)]
        CpuTemp: f32,
        #[serde(default)]
        GpuTemp: f32,
        #[serde(default)]
        Motherboard: String,
        #[serde(default)]
        CpuName: String,
        #[serde(default)]
        GpuName: String,
    }

    if let Ok(content) = fs::read_to_string("hardware_temp.json") {
        if let Ok(data) = serde_json::from_str::<TempData>(&content) {
            let mobo = {
                let t = data.Motherboard.trim();
                if !t.is_empty() && t != "Unknown" {
                    Some(t.to_string())
                } else {
                    None
                }
            };
            let cpu = {
                let t = data.CpuName.trim();
                if !t.is_empty() && t != "Unknown" {
                    Some(t.to_string())
                } else {
                    None
                }
            };
            let gpu = {
                let t = data.GpuName.trim();
                if !t.is_empty() && t != "Unknown" && !is_generic_display_adapter(t) {
                    Some(t.to_string())
                } else {
                    None
                }
            };
            return (data.CpuTemp, data.GpuTemp, mobo, cpu, gpu);
        }
    }
    (0.0, 0.0, None, None, None)
}

#[allow(dead_code)]
pub(crate) fn read_cached_temperature() -> (f32, f32) {
    let (cpu, gpu, _, _, _) = read_cached_temperature_and_specs();
    (cpu, gpu)
}
