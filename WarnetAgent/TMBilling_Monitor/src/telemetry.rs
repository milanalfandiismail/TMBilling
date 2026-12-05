use super::*;

pub(super) fn get_motherboard_serial() -> String {
    if let Ok(com) = COMLibrary::new() {
        if let Ok(con) = WMIConnection::with_namespace_path("ROOT\\CIMV2", com) {
            let query = "SELECT SerialNumber, Product, Manufacturer FROM Win32_BaseBoard";
            if let Ok(list) = con.raw_query::<BaseBoardInfo>(query) {
                if let Some(bb) = list.first() {
                    if let Some(sn) = &bb.SerialNumber {
                        let trimmed = sn.trim();
                        if !trimmed.is_empty() && trimmed != "Unknown" && trimmed != "Default string" && trimmed != "None" {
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

pub(super) fn is_generic_display_adapter(name: &str) -> bool {
    let lower = name.to_lowercase();
    lower.contains("basic display")
        || lower.contains("standard vga")
        || lower.contains("microsoft basic")
        || lower.contains("remote desktop")
        || lower.contains("virtual display")
        || lower.contains("vbox")
        || lower.contains("vmware")
}

pub(super) fn ensure_hardware_helper_daemon() {
    let helper_path = std::env::current_exe()
        .ok()
        .and_then(|mut p| { p.set_file_name("HardwareHelper.exe"); Some(p) })
        .unwrap_or_else(|| std::path::PathBuf::from(".\\HardwareHelper.exe"));

    if helper_path.exists() {
        let _ = Command::new(&helper_path)
            .arg("--daemon")
            .creation_flags(0x08000000 | 0x00000008) // CREATE_NO_WINDOW | DETACHED_PROCESS
            .spawn();
    }
}

pub(super) fn read_cached_temperature_and_specs() -> (f32, f32, Option<String>, Option<String>, Option<String>) {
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
pub(super) fn read_cached_temperature() -> (f32, f32) {
    let (cpu, gpu, _, _, _) = read_cached_temperature_and_specs();
    (cpu, gpu)
}

// =========================================================================
// 3. DETEKSI IDENTITAS JARINGAN AKTIF NATIVE WIN32 (IP, MAC & SPEED LAN REAL-TIME)
// =========================================================================
pub(super) fn get_active_network_telemetry() -> (String, String, String) {
    use winapi::shared::ws2def::AF_INET;
    use winapi::um::iptypes::{IP_ADAPTER_ADDRESSES_LH, GAA_FLAG_SKIP_ANYCAST, GAA_FLAG_SKIP_MULTICAST, GAA_FLAG_SKIP_DNS_SERVER};
    use winapi::um::iphlpapi::GetAdaptersAddresses;
    use std::net::Ipv4Addr;

    let mut buf_len = 16384u32;
    let mut buf: Vec<u8> = vec![0u8; buf_len as usize];
    let flags = GAA_FLAG_SKIP_ANYCAST | GAA_FLAG_SKIP_MULTICAST | GAA_FLAG_SKIP_DNS_SERVER;

    let mut ret = unsafe {
        GetAdaptersAddresses(
            AF_INET as u32,
            flags,
            std::ptr::null_mut(),
            buf.as_mut_ptr() as *mut IP_ADAPTER_ADDRESSES_LH,
            &mut buf_len,
        )
    };

    if ret == 111 { // ERROR_BUFFER_OVERFLOW
        buf.resize(buf_len as usize, 0);
        ret = unsafe {
            GetAdaptersAddresses(
                AF_INET as u32,
                flags,
                std::ptr::null_mut(),
                buf.as_mut_ptr() as *mut IP_ADAPTER_ADDRESSES_LH,
                &mut buf_len,
            )
        };
    }

    if ret == 0 {
        let mut curr = buf.as_ptr() as *const IP_ADAPTER_ADDRESSES_LH;
        while !curr.is_null() {
            unsafe {
                let adapter = &*curr;
                // IfOperStatusUp = 1, IF_TYPE_SOFTWARE_LOOPBACK = 24
                if adapter.OperStatus == 1 && adapter.IfType != 24 {
                    let mac_len = adapter.PhysicalAddressLength as usize;
                    if mac_len == 6 {
                        let mac_bytes = &adapter.PhysicalAddress[..6];
                        let mac_str = format!("{:02X}:{:02X}:{:02X}:{:02X}:{:02X}:{:02X}",
                            mac_bytes[0], mac_bytes[1], mac_bytes[2], mac_bytes[3], mac_bytes[4], mac_bytes[5]);

                        let mut p_addr = adapter.FirstUnicastAddress;
                        while !p_addr.is_null() {
                            let uni = &*p_addr;
                            let lp_sock = uni.Address.lpSockaddr;
                            if !lp_sock.is_null() && (*lp_sock).sa_family == AF_INET as u16 {
                                let sin = lp_sock as *const winapi::shared::ws2def::SOCKADDR_IN;
                                let s_addr = u32::from_be(*(*sin).sin_addr.S_un.S_addr());
                                let ip_obj = Ipv4Addr::from(s_addr);
                                let ip_str = ip_obj.to_string();

                                if ip_str != "127.0.0.1" && !ip_str.starts_with("169.254.") {
                                    let speed_bps = adapter.TransmitLinkSpeed;
                                    let speed_str = if speed_bps >= 1_000_000_000 {
                                        format!("{:.1} Gbps", speed_bps as f64 / 1_000_000_000.0)
                                    } else if speed_bps >= 1_000_000 {
                                        format!("{} Mbps", speed_bps / 1_000_000)
                                    } else if speed_bps > 0 {
                                        format!("{} bps", speed_bps)
                                    } else {
                                        "Unknown".to_string()
                                    };

                                    return (ip_str, mac_str, speed_str);
                                }
                            }
                            p_addr = uni.Next;
                        }
                    }
                }
                curr = adapter.Next;
            }
        }
    }

    ("Unknown".to_string(), "Unknown".to_string(), "Unknown".to_string())
}

pub(super) fn get_active_ip_and_mac() -> (String, String) {
    let (ip, mac, _) = get_active_network_telemetry();
    (ip, mac)
}

#[allow(dead_code)]
pub(super) fn get_nic_speed() -> String {
    let (_, _, speed) = get_active_network_telemetry();
    speed
}



#[derive(Deserialize, Debug)]
struct ProcessorIdOnly {
    ProcessorId: String,
}

pub(super) fn get_cpu_id() -> String {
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

pub(super) fn get_gpu_pnp_id() -> String {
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

pub(super) fn get_ram_serials() -> Vec<String> {
    let mut serials = Vec::new();
    if let Ok(com) = COMLibrary::new() {
        if let Ok(con) = WMIConnection::with_namespace_path("ROOT\\CIMV2", com) {
            let query = "SELECT SerialNumber, Capacity FROM Win32_PhysicalMemory";
            if let Ok(list) = con.raw_query::<PhysicalMemory>(query) {
                for item in list {
                    let sn = item.SerialNumber.map(|s| s.trim().to_string()).unwrap_or_else(|| "Unknown".to_string());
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

pub(super) fn get_disk_serials() -> Vec<String> {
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
