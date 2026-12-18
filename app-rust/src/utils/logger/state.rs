use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};

static LOG_DIR: OnceLock<PathBuf> = OnceLock::new();
static TZ: OnceLock<String> = OnceLock::new();
pub(super) static WRITE: Mutex<()> = Mutex::new(());

/// Panggil sekali saat startup. Panggilan kedua diabaikan sehingga tes tidak saling menimpa.
pub fn init(log_dir: impl Into<PathBuf>, tz_name: impl Into<String>) -> bool {
    let ok_dir = LOG_DIR.set(log_dir.into()).is_ok();
    let _ = TZ.set(tz_name.into());
    ok_dir
}

pub(super) fn log_path() -> PathBuf {
    LOG_DIR
        .get()
        .cloned()
        .unwrap_or_else(|| PathBuf::from("logs"))
        .join("warnet.log")
}

pub(super) fn tz_name() -> &'static str {
    TZ.get()
        .map(String::as_str)
        .unwrap_or(crate::utils::time::DEFAULT_TZ)
}
