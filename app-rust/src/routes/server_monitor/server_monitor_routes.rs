//! Server Monitor: metrik dari LHM Service + kontrol prosesnya.

use axum::extract::State;
use axum::response::Response;
use serde_json::{json, Value};
use std::sync::Arc;

use crate::middleware::auth::{self, Kasir};
use crate::state::AppState;
use crate::utils::http;

type St = State<Arc<AppState>>;

fn lhm_path(st: &AppState) -> std::path::PathBuf {
    st.cfg.root.join("app").join("tmp").join("lhm_metrics.json")
}

/// Nama adaptor/perangkat virtual yang tidak relevan untuk statistik server fisik.
const PERANGKAT_VIRTUAL: [&str; 8] = [
    "vEthernet", "VirtualBox", "VMware", "Hyper-V", "HyperV", "Virtual Adapter", "Wintun", "TAP-Windows",
];

fn nama_virtual(nama: &str) -> bool {
    PERANGKAT_VIRTUAL.iter().any(|k| nama.to_lowercase().contains(&k.to_lowercase()))
}

/// Buang entri NIC/GPU milik mesin virtual agar statistik hanya menampilkan perangkat fisik.
fn saring_virtual(mut data: Value) -> Value {
    for kunci in ["nic", "gpu"] {
        if let Some(arr) = data.get_mut(kunci).and_then(|v| v.as_array_mut()) {
            arr.retain(|e| {
                !e.get("name")
                    .and_then(|n| n.as_str())
                    .map(nama_virtual)
                    .unwrap_or(false)
            });
        }
    }
    data
}

fn offline() -> Value {
    json!({
        "error": "LHM Service Offline",
        "cpu": {"name": "LHM Offline (N/A)", "percent": 0, "cores": 0, "threads": 0, "freq_mhz": 0, "temp": "N/A"},
        "ram": {"percent": 0, "used": 0, "total": 0, "free": 0},
        "disk": [],
        "nic": [],
        "gpu": [{"name": "LHM Offline (N/A)", "load": 0, "mem_used_mb": 0, "mem_total_mb": 0, "temp_c": "N/A"}],
    })
}

pub async fn metrics(State(state): St, kasir: Kasir) -> Response {
    let _ = kasir;
    let path = lhm_path(&state);
    // JSON LHM lebih tua dari 5 detik dianggap offline.
    let segar = tokio::fs::metadata(&path)
        .await
        .ok()
        .and_then(|m| m.modified().ok())
        .and_then(|t| t.elapsed().ok())
        .map(|umur| umur.as_secs() <= 5)
        .unwrap_or(false);
    let data = if segar {
        tokio::fs::read_to_string(&path)
            .await
            .ok()
            .and_then(|s| serde_json::from_str::<Value>(&s).ok())
    } else {
        None
    }
    .unwrap_or_else(offline);
    http::json(200, json!({"success": true, "data": saring_virtual(data)}))
}

pub async fn lhm_start(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let exe = state
        .cfg
        .root
        .join("app")
        .join("services")
        .join("server_monitor")
        .join("TMLHMService.exe");
    if !exe.exists() {
        return http::json(
            404,
            json!({"success": false, "error": format!("Executable TMLHMService.exe tidak ditemukan di {}!", exe.display())}),
        );
    }
    let script = format!(
        "Start-Process \"{}\" -Verb RunAs -WindowStyle Hidden",
        exe.display()
    );
    let _ = tokio::process::Command::new("powershell")
        .args(["-NoProfile", "-Command", &script])
        .spawn();
    http::json(
        200,
        json!({"success": true, "message": "Permintaan aktivasi LHM Service dikirim. Harap setujui prompt UAC di server."}),
    )
}

pub async fn lhm_stop(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let _ = tokio::process::Command::new("taskkill")
        .args(["/F", "/IM", "TMLHMService.exe"])
        .output()
        .await;
    let _ = tokio::fs::remove_file(lhm_path(&state)).await;
    http::json(
        200,
        json!({"success": true, "message": "LHM Service dimatikan."}),
    )
}

pub async fn lhm_status(State(_state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let out = tokio::process::Command::new("tasklist")
        .args(["/FI", "IMAGENAME eq TMLHMService.exe"])
        .output()
        .await;
    let running = out
        .ok()
        .map(|o| String::from_utf8_lossy(&o.stdout).contains("TMLHMService.exe"))
        .unwrap_or(false);
    http::json(200, json!({"success": true, "is_running": running}))
}