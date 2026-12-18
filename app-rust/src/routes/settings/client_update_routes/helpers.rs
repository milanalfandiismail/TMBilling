use std::path::PathBuf;
use std::sync::Arc;

use crate::repositories::sesi as sesi_repo;
use crate::state::AppState;

pub(super) fn update_folder(state: &AppState) -> PathBuf {
    state.cfg.root.join("client-update")
}

pub(super) fn update_exe_path(state: &AppState) -> PathBuf {
    update_folder(state).join("TMBilling.exe")
}

pub(super) fn format_bytes(bytes: u64) -> String {
    const KB: u64 = 1024;
    const MB: u64 = KB * 1024;
    if bytes >= MB {
        format!("{:.2} MB", bytes as f64 / MB as f64)
    } else if bytes >= KB {
        format!("{:.2} KB", bytes as f64 / KB as f64)
    } else {
        format!("{} B", bytes)
    }
}

pub(super) async fn is_pc_in_system_mode(
    state: &Arc<AppState>,
    pc_id: i64,
    is_admin_mode: bool,
) -> bool {
    if !is_admin_mode {
        return false;
    }
    match sesi_repo::get_aktif_by_pc(&state.pool, pc_id).await {
        Ok(Some(s)) => {
            s.nama_guest
                .clone()
                .unwrap_or_default()
                .trim()
                .to_uppercase()
                == "SYSTEM"
        }
        _ => false,
    }
}
