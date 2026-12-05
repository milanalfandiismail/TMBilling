#![windows_subsystem = "windows"]
#![allow(non_snake_case)]
#![allow(unused_imports)]

use std::process::Command;
use std::os::windows::process::CommandExt;
use std::thread;
use std::time::Duration;
use std::fs;
use std::fs::File;
use std::fs::OpenOptions;
use std::os::windows::fs::OpenOptionsExt;
use std::path::Path;
use serde_json::json;
use serde::Deserialize;
use once_cell::sync::OnceCell;
use wmi::{COMLibrary, WMIConnection};
use winreg::enums::*;
use winreg::RegKey;
use des::cipher::{generic_array::GenericArray, BlockEncrypt, KeyInit};
use des::Des;
use sha2::{Sha256, Digest};
use once_cell::sync::Lazy;
use std::sync::{Mutex, RwLock};
use std::time::Instant;

static VNC_ACTIVE: Lazy<Mutex<bool>> = Lazy::new(|| Mutex::new(false));
static VNC_LAST_ACTIVE: Lazy<Mutex<Instant>> = Lazy::new(|| Mutex::new(Instant::now()));

static SYSTEM_MONITOR: Lazy<Mutex<sysinfo::System>> = Lazy::new(|| {
    let mut sys = sysinfo::System::new_all();
    sys.refresh_all();
    Mutex::new(sys)
});

#[derive(Clone, Debug)]
struct ClientConfig {
    server_base_url: String,
    api_key: String,
    em_user: String,
    em_token: String,
}

static CACHED_CONFIG: Lazy<RwLock<Option<ClientConfig>>> = Lazy::new(|| RwLock::new(None));

#[derive(Clone, Debug)]
struct StaticSpecs {
    motherboard: String,
    cpu_name: String,
    gpu_name: String,
}

static CACHED_SPECS: Lazy<RwLock<StaticSpecs>> = Lazy::new(|| {
    RwLock::new(StaticSpecs {
        motherboard: "Unknown".to_string(),
        cpu_name: "Unknown".to_string(),
        gpu_name: "Unknown".to_string(),
    })
});

fn cleanup_runtime_temp_files() {
    let _ = fs::remove_file("hardware_temp.json");
    let _ = fs::remove_file("hardware_temp.json.tmp");
    let _ = fs::remove_file("hardware_interval.txt");
}

fn wait_for_hardware_temp_ready(max_wait_secs: u64) {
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

fn get_effective_hardware_specs(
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

        return (guard.motherboard.clone(), guard.cpu_name.clone(), guard.gpu_name.clone());
    }

    (
        mobo_cache.unwrap_or_else(|| "Unknown".to_string()),
        cpu_cache.unwrap_or_else(|| "Unknown".to_string()),
        gpu_cache.unwrap_or_else(|| "Unknown".to_string()),
    )
}

#[derive(Clone, Debug, serde::Serialize)]
struct CachedHardwareSerials {
    motherboard_serial: String,
    cpu_id: String,
    gpu_pnp_id: String,
    ram_serials: Vec<String>,
    disk_serials: Vec<String>,
}

static STATIC_SERIALS: Lazy<CachedHardwareSerials> = Lazy::new(|| {
    let mobo = get_motherboard_serial();
    let cpu_id = get_cpu_id();
    let gpu_pnp = get_gpu_pnp_id();
    let ram = get_ram_serials();
    let disk = get_disk_serials();
    CachedHardwareSerials {
        motherboard_serial: mobo,
        cpu_id,
        gpu_pnp_id: gpu_pnp,
        ram_serials: ram,
        disk_serials: disk,
    }
});

// =========================================================================
// 1. EMBEDDED FILES ENGINE (Auto-Extract File Pendukung dari dalam Rust!)
// =========================================================================
const HARDWARE_HELPER_BYTES: &[u8] = include_bytes!("../HardwareHelper.exe");
const LIBRE_DLL_BYTES: &[u8] = include_bytes!("../LibreHardwareMonitorLib.dll");
const HID_DLL_BYTES: &[u8] = include_bytes!("../HidSharp.dll");

fn extract_embedded_files() {
    let _ = fs::write("HardwareHelper.exe", HARDWARE_HELPER_BYTES);
    if !Path::new("LibreHardwareMonitorLib.dll").exists() {
        let _ = fs::write("LibreHardwareMonitorLib.dll", LIBRE_DLL_BYTES);
    }
    if !Path::new("HidSharp.dll").exists() {
        let _ = fs::write("HidSharp.dll", HID_DLL_BYTES);
    }
}

// =========================================================================
// 2. HARDWARE IDENTIFIERS & SENSORS ENGINE
// =========================================================================
#[derive(Deserialize, Debug)]
struct BaseBoardInfo {
    SerialNumber: Option<String>,
    Product: Option<String>,
    Manufacturer: Option<String>,
}

mod telemetry;
use telemetry::*;

// =========================================================================
// 4. HEX-XOR OBFUSCATION SYSTEM
// =========================================================================
#[allow(dead_code)]

fn obfuscate(input: &str) -> String {
    let key = b"TMBillingSecretKey2026SecureObfuscation";
    let hex_chars: Vec<String> = input.as_bytes().iter().enumerate().map(|(i, &b)| {
        format!("{:02x}", b ^ key[i % key.len()])
    }).collect();
    hex_chars.join("")
}

fn deobfuscate(hex_input: &str) -> String {
    let key = b"TMBillingSecretKey2026SecureObfuscation";
    let mut bytes = Vec::new();
    for i in (0..hex_input.len()).step_by(2) {
        if i + 2 <= hex_input.len() {
            if let Ok(b) = u8::from_str_radix(&hex_input[i..i+2], 16) {
                bytes.push(b ^ key[(i/2) % key.len()]);
            }
        }
    }
    String::from_utf8(bytes).unwrap_or_default()
}

fn is_obfuscated(input: &str) -> bool {
    let input = input.trim();
    if input.is_empty() || input.len() % 2 != 0 {
        return false;
    }
    if !input.chars().all(|c| c.is_ascii_hexdigit()) {
        return false;
    }
    let deobf = deobfuscate(input);
    if deobf.is_empty() {
        return false;
    }
    deobf.chars().all(|c| c.is_ascii() && !c.is_control())
}

fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    format!("{:x}", hasher.finalize())
}

fn to_sha256_hash(val: &str) -> String {
    let val = val.trim();
    if val.len() == 64 && val.chars().all(|c| c.is_ascii_hexdigit()) {
        val.to_lowercase()
    } else if is_obfuscated(val) {
        let deobf = deobfuscate(val);
        sha256_hex(&deobf)
    } else {
        sha256_hex(val)
    }
}

// =========================================================================
// 5. CONFIGURATION LOADER (Registry Primary, config.ini Fallback & Auto-Sync)
// =========================================================================
fn load_config() -> (String, String, String, String) {
    let mut reg_url = None;
    let mut reg_api_key = None;
    let mut reg_em_user = None;
    let mut reg_em_token = None;

    // 1. Coba baca dari Registry (HKLM dulu, fallback ke HKCU)
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let reg_subkey = hklm.open_subkey("Software\\TMBilling").or_else(|_| hkcu.open_subkey("Software\\TMBilling"));

    if let Ok(subkey) = reg_subkey {
        if let Ok(u) = subkey.get_value::<String, _>("Url") {
            if !u.trim().is_empty() {
                reg_url = Some(u);
            }
        }
        if let Ok(k) = subkey.get_value::<String, _>("ApiKey") {
            let k_trimmed = k.trim().to_string();
            if !k_trimmed.is_empty() {
                if is_obfuscated(&k_trimmed) {
                    reg_api_key = Some(deobfuscate(&k_trimmed));
                } else {
                    reg_api_key = Some(k_trimmed);
                }
            }
        }
        if let Ok(user) = subkey.get_value::<String, _>("EmergencyUser") {
            let user_trimmed = user.trim().to_string();
            if !user_trimmed.is_empty() {
                reg_em_user = Some(to_sha256_hash(&user_trimmed));
            }
        }
        if let Ok(t) = subkey.get_value::<String, _>("EmergencyToken") {
            let t_trimmed = t.trim().to_string();
            if !t_trimmed.is_empty() {
                reg_em_token = Some(to_sha256_hash(&t_trimmed));
            }
        }
    }

    // 2. Baca dari config.ini lokal
    let mut ini_url = None;
    let mut ini_api_key = None;
    let mut ini_em_user = None;
    let mut ini_em_token = None;
    let mut ini_api_key_is_plain = false;
    if let Ok(content) = fs::read_to_string("config.ini") {
        for line in content.lines() {
            let line = line.trim();
            if line.starts_with(';') || line.starts_with('#') || line.is_empty() {
                continue;
            }
            if let Some(pos) = line.find('=') {
                let key = line[..pos].trim().to_lowercase();
                let val = line[pos + 1..].trim().to_string();
                if key == "url" {
                    if !val.is_empty() {
                        ini_url = Some(val);
                    }
                } else if key == "apikey" || key == "api_key" {
                    if !val.is_empty() {
                        if is_obfuscated(&val) {
                            ini_api_key = Some(deobfuscate(&val));
                        } else {
                            ini_api_key = Some(val.clone());
                            ini_api_key_is_plain = true;
                        }
                    }
                } else if key == "emergencyuser" || key == "emergency_user" {
                    if !val.is_empty() {
                        ini_em_user = Some(to_sha256_hash(&val));
                    }
                } else if key == "emergencytoken" || key == "emergency_token" {
                    if !val.is_empty() {
                        ini_em_token = Some(to_sha256_hash(&val));
                    }
                }
            }
        }
    }



    // 3. Heuristic Gabungan Cerdas:
    let url = ini_url.clone().or(reg_url).unwrap_or_else(|| "http://127.0.0.1:7015".to_string());
    
    let api_key = if ini_api_key_is_plain {
        ini_api_key.or(reg_api_key).unwrap_or_else(|| "TM2026QWERTY-api-key".to_string())
    } else {
        reg_api_key.or(ini_api_key).unwrap_or_else(|| "TM2026QWERTY-api-key".to_string())
    };

    let em_user = reg_em_user.or(ini_em_user).unwrap_or_default();
    let em_token = reg_em_token.or(ini_em_token).unwrap_or_default();

    (url, api_key, em_user, em_token)
}

fn get_cached_config() -> (String, String, String, String) {
    if let Ok(guard) = CACHED_CONFIG.read() {
        if let Some(cfg) = &*guard {
            return (cfg.server_base_url.clone(), cfg.api_key.clone(), cfg.em_user.clone(), cfg.em_token.clone());
        }
    }
    let (url, key, u, t) = load_config();
    if let Ok(mut guard) = CACHED_CONFIG.write() {
        *guard = Some(ClientConfig {
            server_base_url: url.clone(),
            api_key: key.clone(),
            em_user: u.clone(),
            em_token: t.clone(),
        });
    }
    (url, key, u, t)
}

fn get_uninstall_token_from_temp() -> String {
    use std::io::Read;
    let mut temp_path = std::env::temp_dir();
    temp_path.push("tmb_uninstall.token");
    
    if let Ok(mut file) = std::fs::File::open(temp_path) {
        let mut contents = String::new();
        if file.read_to_string(&mut contents).is_ok() {
            let clean = contents.trim().to_string();
            if !clean.is_empty() {
                return clean;
            }
        }
    }
    "TM_UNINSTALL_SAFE_2026".to_string()
}

fn check_stop_token_monitor() -> bool {
    let mut possible_paths = Vec::new();
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        possible_paths.push(exe_dir.join("stop.token"));
    }
    possible_paths.extend([
        std::path::PathBuf::from("stop.token"),
        std::path::PathBuf::from(r"C:\TMBILLING\stop.token"),
    ]);
    if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        possible_paths.push(
            std::path::PathBuf::from(localappdata)
                .join("TMBilling")
                .join("stop.token"),
        );
    }

    for p in possible_paths {
        if p.exists() {
            use std::io::Read;
            if let Ok(mut file) = std::fs::File::open(&p) {
                let mut contents = String::new();
                if file.read_to_string(&mut contents).is_ok() {
                    let clean_content = contents.trim();
                    let secret_token = get_uninstall_token_from_temp();
                    if clean_content == secret_token {
                        return true;
                    }

                    // Cek juga kecocokan dengan token darurat (Emergency Token) via SHA-256 hash atau direct match
                    let (_, _, _, em_token) = load_config();
                    let clean_hash = sha256_hex(clean_content);
                    if clean_hash.eq_ignore_ascii_case(&em_token.trim()) || clean_content == em_token.trim() {
                        return true;
                    }
                }
            }
        }
    }
    false
}

fn acquire_self_lock(lock_path: &str) -> Option<std::fs::File> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::fs::OpenOptionsExt;
        std::fs::OpenOptions::new()
            .write(true)
            .create(true)
            .share_mode(0) // Exclusive Lock
            .open(lock_path)
            .ok()
    }
    #[cfg(not(target_os = "windows"))]
    {
        None
    }
}

fn get_active_window_title() -> String {
    use winapi::um::winuser::{GetForegroundWindow, GetWindowTextW, GetWindowTextLengthW};
    use std::os::windows::ffi::OsStringExt;
    use std::ffi::OsString;

    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.is_null() {
            return "Idle / None".to_string();
        }

        let length = GetWindowTextLengthW(hwnd);
        if length == 0 {
            return "Idle / None".to_string();
        }

        let mut buffer: Vec<u16> = vec![0; (length + 1) as usize];
        let copied = GetWindowTextW(hwnd, buffer.as_mut_ptr(), buffer.len() as i32);

        if copied > 0 {
            let os_string = OsString::from_wide(&buffer[..copied as usize]);
            return os_string.to_string_lossy().into_owned();
        }
    }
    "Idle / None".to_string()
}

mod vnc;
use vnc::*;
fn send_telemetry_snapshot(server_base_url: &str, api_key: &str) -> Option<u64> {
    if server_base_url.is_empty() {
        return None;
    }

    let (ip_address, mac_address, nic_speed) = get_active_network_telemetry();
    let (cpu_temp, gpu_temp, mobo_cache, cpu_cache, gpu_cache) = read_cached_temperature_and_specs();

    let mut cpu_usage = 0.0f32;
    let mut total_ram = "Unknown".to_string();
    let mut process_list = Vec::new();

    if let Ok(mut sys) = SYSTEM_MONITOR.lock() {
        sys.refresh_cpu_usage();
        sys.refresh_processes();

        cpu_usage = sys.global_cpu_info().cpu_usage();
        total_ram = format!("{:.2} GB", sys.total_memory() as f64 / 1024.0 / 1024.0 / 1024.0);

        for (_pid, process) in sys.processes() {
            let memory_bytes = process.memory();
            if memory_bytes > 10_485_760 { // 10 MB
                process_list.push(json!({
                    "Name": process.name().to_string(),
                    "Title": format!("Mem: {} MB", memory_bytes / 1024 / 1024)
                }));
            }
        }
    }

    let (final_mobo, final_cpu, final_gpu) = get_effective_hardware_specs(mobo_cache, cpu_cache, gpu_cache);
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

    let server_url = format!("{}/api/v1/public/monitor", server_base_url.trim_end_matches('/'));
    let resp = ureq::post(&server_url)
        .set("X-Client-Key", api_key)
        .send_json(payload);

    match resp {
        Ok(response) => {
            log_debug(&format!("Telemetry snapshot terkirim ke server! IP: {}, MAC: {}, Speed: {}", ip_address, mac_address, nic_speed));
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

fn execute_windows_taskkill(process_name: &str) {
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

fn poll_and_execute_fast_commands(server_base_url: &str, api_key: &str) {
    let (ip_address, mac_address) = get_active_ip_and_mac();
    let poll_url = format!("{}/api/v1/public/client/fast_poll", server_base_url.trim_end_matches('/'));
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
                        let vnc_stopped_url = format!("{}/api/v1/public/client/vnc_stopped", server_base_url.trim_end_matches('/'));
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
                        log_debug(&format!("Menerima perintah on-demand KILL PROCESS: {}", process_name));
                        execute_windows_taskkill(&process_name);
                        thread::sleep(Duration::from_millis(500));
                        send_telemetry_snapshot(server_base_url, api_key);
                    }
                } else if let Some(cmd_obj) = cmd_val.as_object() {
                    if let Some(type_val) = cmd_obj.get("type").and_then(|v| v.as_str()) {
                        if type_val == "vnc_start" {
                            let password = cmd_obj.get("vnc_password").and_then(|v| v.as_str()).unwrap_or("");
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

                            let vnc_ready_url = format!("{}/api/v1/public/client/vnc_ready", server_base_url.trim_end_matches('/'));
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
                                log_debug(&format!("Mengirim callback ready=false, hasil: {:?}", post_res));
                            } else {
                                log_debug("VNC server berhasil dijalankan!");
                                let post_res = ureq::post(&vnc_ready_url)
                                    .set("X-Client-Key", api_key)
                                    .send_json(json!({
                                        "ip_address": ip_address,
                                        "mac_address": mac_address,
                                        "ready": true
                                    }));
                                log_debug(&format!("Mengirim callback ready=true, hasil: {:?}", post_res));
                            }
                        }
                    }
                }
            }
        }
    }
}

// =========================================================================
// 6. MAIN RUN ENGINE
// =========================================================================
/// Layer 3: File Lock - Prevent rename/delete while running
#[cfg(not(debug_assertions))]
fn lock_executable_file() -> Result<File, std::io::Error> {
    let exe_path = std::env::current_exe()?;
    OpenOptions::new()
        .read(true)
        .share_mode(0x00000001)
        .open(&exe_path)
}

#[cfg(not(debug_assertions))]
static FILE_LOCK: OnceCell<File> = OnceCell::new();

fn update_hardware_helper_interval(interval_secs: u64) {
    use std::sync::atomic::{AtomicU64, Ordering};
    static LAST_WRITTEN_INTERVAL: AtomicU64 = AtomicU64::new(0);

    if LAST_WRITTEN_INTERVAL.swap(interval_secs, Ordering::Relaxed) != interval_secs {
        let _ = fs::write("hardware_interval.txt", interval_secs.to_string());
    }
}

#[cfg(not(debug_assertions))]
fn verify_file_integrity() -> Result<(), String> {
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let hklm_key = hklm.open_subkey("Software\\TMBilling").ok();
    let hkcu_key = hkcu.open_subkey("Software\\TMBilling").ok();
    let expected_hash: String = match hklm_key {
        Some(k) => match k.get_value::<String, _>("Hash_TMMonitor") {
            Ok(val) => val,
            Err(_) => hkcu_key
                .ok_or("Integrity hash not found in registry")?
                .get_value("Hash_TMMonitor")
                .map_err(|_| "Integrity hash not found in registry")?,
        },
        None => hkcu_key
            .ok_or("Registry key not found")?
            .get_value("Hash_TMMonitor")
            .map_err(|_| "Integrity hash not found in registry")?,
    };
    let exe_path = std::env::current_exe().map_err(|e| format!("Cannot get exe path: {}", e))?;
    let mut file = std::fs::File::open(&exe_path).map_err(|e| format!("Cannot open exe for hashing: {}", e))?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; 8192];
    loop {
        let n = std::io::Read::read(&mut file, &mut buffer).map_err(|e| format!("Cannot read exe: {}", e))?;
        if n == 0 { break; }
        hasher.update(&buffer[..n]);
    }
    let current_hash = format!("{:X}", hasher.finalize());
    if expected_hash.eq_ignore_ascii_case(&current_hash) {
        Ok(())
    } else {
        Err("File integrity check failed - executable may have been modified".to_string())
    }
}

fn main() {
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
        use sysinfo::System;
        use std::os::windows::process::CommandExt;
        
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
    thread::spawn(move || {
        loop {
            let (server_base_url, api_key, _, _) = get_cached_config();
            if !server_base_url.is_empty() {
                poll_and_execute_fast_commands(&server_base_url, &api_key);
            }
            thread::sleep(Duration::from_secs(2));
        }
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


#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_obfuscation() {
        let encrypted = obfuscate_vnc_password("milan");
        println!("ENCRYPTED MILAN: {:?}", encrypted);
        assert_eq!(encrypted, vec![251, 239, 20, 218, 120, 248, 213, 8]);
    }

    #[test]
    fn netstat_matches_exact_port_only() {
        assert!(is_established_for_port("  TCP    0.0.0.0:5900    10.0.0.5:52000    ESTABLISHED    4321", 5900));
        assert!(!is_established_for_port("  TCP    0.0.0.0:59001   10.0.0.5:52000    ESTABLISHED    4321", 5900));
        assert!(!is_established_for_port("  TCP    0.0.0.0:5900    127.0.0.1:52000    ESTABLISHED    4321", 5900));
        assert!(!is_established_for_port("  TCP    0.0.0.0:5900    10.0.0.5:52000    LISTENING    4321", 5900));
    }

    #[test]
    fn netstat_listener_pid_parsed() {
        let out = "  TCP    0.0.0.0:5900    0.0.0.0:0    LISTENING    7788";
        assert_eq!(listening_pid_from_netstat(out, 5900), Some("7788".to_string()));
        assert_eq!(listening_pid_from_netstat(out, 5901), None);
    }
}
