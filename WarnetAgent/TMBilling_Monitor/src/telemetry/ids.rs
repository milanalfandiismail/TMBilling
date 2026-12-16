use super::*;

#[derive(Deserialize, Debug)]
struct ProcessorIdOnly {
    ProcessorId: String,
}

pub(crate) fn get_cpu_id() -> String {
    if let Ok(com) = COMLibrary::new() {
        if let Ok(con) = WMIConnection::with_namespace_path("ROOT\\CIMV2", com) {
            let query = "SELECT ProcessorId FROM Win32_Processor";
            if let Ok(list) = con.raw_query::<ProcessorIdOnly>(query) {
                if let Some(cpu) = list.first() {
                    return cpu.ProcessorId.trim().to_string();
                }
            }
        }
    }
    "Unknown".to_string()
}

#[derive(Deserialize, Debug)]
struct VideoControllerPnp {
    PNPDeviceID: Option<String>,
    Name: Option<String>,
}

pub(crate) fn get_gpu_pnp_id() -> String {
    if let Ok(com) = COMLibrary::new() {
        if let Ok(con) = WMIConnection::with_namespace_path("ROOT\\CIMV2", com) {
            let query = "SELECT PNPDeviceID, Name FROM Win32_VideoController";
            if let Ok(list) = con.raw_query::<VideoControllerPnp>(query) {
                let mut fallback_pnp = None;
                for gpu in list {
                    if let Some(pnp) = gpu.PNPDeviceID {
                        let trimmed = pnp.trim();
                        if trimmed.is_empty() {
                            continue;
                        }
                        let name = gpu.Name.unwrap_or_default();
                        if trimmed.starts_with("PCI\\") && !is_generic_display_adapter(&name) {
                            return trimmed.to_string();
                        }
                        if fallback_pnp.is_none() {
                            fallback_pnp = Some(trimmed.to_string());
                        }
                    }
                }
                if let Some(fb) = fallback_pnp {
                    return fb;
                }
            }
        }
    }
    "Unknown".to_string()
}

#[derive(Deserialize, Debug)]
struct PhysicalMemory {
    SerialNumber: Option<String>,
    Capacity: Option<u64>,
}

pub(crate) fn get_ram_serials() -> Vec<String> {
    let mut serials = Vec::new();
    if let Ok(com) = COMLibrary::new() {
        if let Ok(con) = WMIConnection::with_namespace_path("ROOT\\CIMV2", com) {
            let query = "SELECT SerialNumber, Capacity FROM Win32_PhysicalMemory";
            if let Ok(list) = con.raw_query::<PhysicalMemory>(query) {
                for item in list {
                    let sn = item
                        .SerialNumber
                        .map(|s| s.trim().to_string())
                        .unwrap_or_else(|| "Unknown".to_string());
                    let cap = item.Capacity.unwrap_or(0);
                    serials.push(format!("{}_{}", sn, cap));
                }
            }
        }
    }
    serials
}

#[derive(Deserialize, Debug)]
struct DiskDrive {
    SerialNumber: Option<String>,
    Model: Option<String>,
}

pub(crate) fn get_disk_serials() -> Vec<String> {
    let mut serials = Vec::new();
    if let Ok(com) = COMLibrary::new() {
        if let Ok(con) = WMIConnection::with_namespace_path("ROOT\\CIMV2", com) {
            let query = "SELECT SerialNumber, Model FROM Win32_DiskDrive";
            if let Ok(list) = con.raw_query::<DiskDrive>(query) {
                for item in list {
                    let sn = match item.SerialNumber {
                        Some(s) => s.trim().to_string(),
                        None => continue,
                    };
                    let model = item.Model.unwrap_or_default().trim().to_string();

                    if sn.is_empty() || sn.to_lowercase().contains("unknown") {
                        continue;
                    }

                    let model_lower = model.to_lowercase();
                    if model_lower.contains("ccboot")
                        || model_lower.contains("iscsi")
                        || model_lower.contains("scsi")
                        || model_lower.contains("virtual")
                        || model_lower.contains("sanboot")
                        || model_lower.contains("superspeed")
                    {
                        continue;
                    }

                    serials.push(format!("{}_{}", model, sn));
                }
            }
        }
    }
    serials
}
