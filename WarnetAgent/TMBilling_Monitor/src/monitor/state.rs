use super::super::*;

pub(crate) static VNC_ACTIVE: Lazy<Mutex<bool>> = Lazy::new(|| Mutex::new(false));
pub(crate) static VNC_LAST_ACTIVE: Lazy<Mutex<Instant>> = Lazy::new(|| Mutex::new(Instant::now()));

pub(crate) static SYSTEM_MONITOR: Lazy<Mutex<sysinfo::System>> = Lazy::new(|| {
    let mut sys = sysinfo::System::new_all();
    sys.refresh_all();
    Mutex::new(sys)
});

#[derive(Clone, Debug)]
pub(crate) struct ClientConfig {
    pub(crate) server_base_url: String,
    pub(crate) api_key: String,
    pub(crate) em_user: String,
    pub(crate) em_token: String,
}

pub(crate) static CACHED_CONFIG: Lazy<RwLock<Option<ClientConfig>>> =
    Lazy::new(|| RwLock::new(None));

#[derive(Clone, Debug)]
pub(crate) struct StaticSpecs {
    pub(crate) motherboard: String,
    pub(crate) cpu_name: String,
    pub(crate) gpu_name: String,
}

pub(crate) static CACHED_SPECS: Lazy<RwLock<StaticSpecs>> = Lazy::new(|| {
    RwLock::new(StaticSpecs {
        motherboard: "Unknown".to_string(),
        cpu_name: "Unknown".to_string(),
        gpu_name: "Unknown".to_string(),
    })
});

#[derive(Clone, Debug, serde::Serialize)]
pub(crate) struct CachedHardwareSerials {
    pub(crate) motherboard_serial: String,
    pub(crate) cpu_id: String,
    pub(crate) gpu_pnp_id: String,
    pub(crate) ram_serials: Vec<String>,
    pub(crate) disk_serials: Vec<String>,
}

pub(crate) static STATIC_SERIALS: Lazy<CachedHardwareSerials> = Lazy::new(|| {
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

pub(crate) const HARDWARE_HELPER_BYTES: &[u8] = include_bytes!("../../HardwareHelper.exe");
pub(crate) const LIBRE_DLL_BYTES: &[u8] = include_bytes!("../../LibreHardwareMonitorLib.dll");
pub(crate) const HID_DLL_BYTES: &[u8] = include_bytes!("../../HidSharp.dll");

#[derive(Deserialize, Debug)]
pub(crate) struct BaseBoardInfo {
    pub(crate) SerialNumber: Option<String>,
    pub(crate) Product: Option<String>,
    pub(crate) Manufacturer: Option<String>,
}
