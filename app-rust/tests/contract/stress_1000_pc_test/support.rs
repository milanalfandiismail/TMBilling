use std::path::PathBuf;
use std::time::Instant;
use windows_sys::Win32::System::ProcessStatus::{GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS};
use windows_sys::Win32::System::Threading::{GetCurrentProcess, GetProcessTimes};

pub(super) const KUNCI: &str = "kunci-uji-client-1000";

pub(super) struct TempDir(pub(super) PathBuf);
impl TempDir {
    pub(super) fn new(tag: &str) -> Self {
        let mut path = std::env::temp_dir();
        path.push(format!(
            "tm_stress_{tag}_{}_{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        std::fs::create_dir_all(&path).unwrap();
        Self(path)
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

pub(super) fn get_memory_mb() -> f64 {
    #[cfg(windows)]
    unsafe {
        let mut pmc: PROCESS_MEMORY_COUNTERS = std::mem::zeroed();
        let handle = GetCurrentProcess();
        if GetProcessMemoryInfo(
            handle,
            &mut pmc,
            std::mem::size_of::<PROCESS_MEMORY_COUNTERS>() as u32,
        ) != 0
        {
            return (pmc.WorkingSetSize as f64) / (1024.0 * 1024.0);
        }
    }
    0.0
}

pub(super) struct CpuSample {
    instant: Instant,
    kernel_100ns: u64,
    user_100ns: u64,
}

impl CpuSample {
    pub(super) fn capture() -> Self {
        #[cfg(windows)]
        unsafe {
            let handle = GetCurrentProcess();
            let mut creation = std::mem::zeroed();
            let mut exit = std::mem::zeroed();
            let mut kernel = std::mem::zeroed();
            let mut user = std::mem::zeroed();
            if GetProcessTimes(handle, &mut creation, &mut exit, &mut kernel, &mut user) != 0 {
                let k = ((kernel.dwHighDateTime as u64) << 32) | (kernel.dwLowDateTime as u64);
                let u = ((user.dwHighDateTime as u64) << 32) | (user.dwLowDateTime as u64);
                return Self {
                    instant: Instant::now(),
                    kernel_100ns: k,
                    user_100ns: u,
                };
            }
        }
        Self {
            instant: Instant::now(),
            kernel_100ns: 0,
            user_100ns: 0,
        }
    }

    pub(super) fn calculate_cpu_pct(&self, next: &Self) -> f64 {
        let elapsed_secs = next.instant.duration_since(self.instant).as_secs_f64();
        if elapsed_secs <= 0.0 {
            return 0.0;
        }
        let total_cpu_100ns = (next.kernel_100ns.saturating_sub(self.kernel_100ns))
            + (next.user_100ns.saturating_sub(self.user_100ns));
        let cpu_seconds = (total_cpu_100ns as f64) / 10_000_000.0;
        let num_cpus = num_cpus::get().max(1) as f64;
        (cpu_seconds / (elapsed_secs * num_cpus)) * 100.0
    }
}

pub(crate) mod num_cpus {
    pub(crate) fn get() -> usize {
        std::thread::available_parallelism()
            .map(|n| n.get())
            .unwrap_or(4)
    }
}
