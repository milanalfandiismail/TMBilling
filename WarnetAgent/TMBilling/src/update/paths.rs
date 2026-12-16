use std::path::{Path, PathBuf};

/// `TMBilling.old.exe` = cadangan exe sebelumnya, `TMBilling.new.exe` = paket terunduh,
/// `TMBilling.update.exe` = salinan exe yang menjalankan swap setelah klien keluar.
pub fn swap_paths(dir: &Path) -> [PathBuf; 4] {
    [
        dir.join("TMBilling.exe"),
        dir.join("TMBilling.old.exe"),
        dir.join("TMBilling.new.exe"),
        dir.join("TMBilling.update.exe"),
    ]
}

/// Argumen helper swap: `--apply-update <paket-baru> <exe-tujuan>`.
pub fn apply_args() -> Option<(PathBuf, PathBuf)> {
    let mut args = std::env::args().skip(1);
    if args.next().as_deref() != Some("--apply-update") {
        return None;
    }
    let new = args.next()?;
    let exe = args.next()?;
    Some((new.into(), exe.into()))
}
