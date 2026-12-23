//! Baris `hardware_monitor` (baseline anti-maling + metrik terakhir).

use serde_json::Value;

use crate::utils::time;

#[derive(Debug, Clone, sqlx::FromRow, serde::Serialize)]
pub struct HardwareMonitor {
    pub id: i64,
    pub pc_id: i64,
    pub cpu_usage: Option<f64>,
    pub cpu_temp: Option<f64>,
    pub gpu_temp: Option<f64>,
    pub total_ram: Option<String>,
    pub nic_speed: Option<String>,
    pub motherboard: Option<String>,
    pub cpu_name: Option<String>,
    pub gpu_name: Option<String>,
    pub active_window: Option<String>,
    pub hardware_baseline: Option<String>,
    pub hardware_current_specs: Option<String>,
    pub hardware_mismatch: Option<bool>,
    pub hardware_mismatch_desc: Option<String>,
    pub hardware_mismatch_time: Option<String>,
    pub hardware_cctv_window: Option<String>,
    pub hardware_last_sync: Option<String>,
    pub last_update: Option<String>,
}

pub const KOLOM: &str = "id, pc_id, cpu_usage, cpu_temp, gpu_temp, total_ram, nic_speed, motherboard, \
cpu_name, gpu_name, active_window, hardware_baseline, hardware_current_specs, hardware_mismatch, \
hardware_mismatch_desc, hardware_mismatch_time, hardware_cctv_window, hardware_last_sync, last_update";

impl HardwareMonitor {
    pub fn to_json(
        &self,
        metric: Option<&Value>,
        health: &Value,
        pc: (&str, &str, i64, &str),
        tz: &str,
    ) -> Value {
        let mut out = serde_json::json!({
            "id": self.id,
            "pc_id": self.pc_id,
            "cpu_usage": self.cpu_usage,
            "cpu_temp": self.cpu_temp,
            "gpu_temp": self.gpu_temp,
            "total_ram": self.total_ram,
            "nic_speed": self.nic_speed,
            "motherboard": self.motherboard,
            "cpu_name": self.cpu_name,
            "gpu_name": self.gpu_name,
            "active_window": self.active_window,
            "last_update": self.last_update.as_deref().map(time::tanpa_fraksi),
            "last_update_display": self
                .last_update
                .as_deref()
                .and_then(|r| time::format_display_opt(Some(r), tz)),
            "last_update_ts": self.last_update.as_deref().and_then(time::parse_dt).map(|d| d.and_utc().timestamp_millis()),
            "hardware_baseline": self.hardware_baseline,
            "hardware_current_specs": self.hardware_current_specs,
            "hardware_mismatch": self.hardware_mismatch.unwrap_or(false),
            "hardware_mismatch_desc": self.hardware_mismatch_desc,
            "hardware_mismatch_time": self.hardware_mismatch_time.as_deref().map(time::tanpa_fraksi),
            "hardware_mismatch_time_display": self
                .hardware_mismatch_time
                .as_deref()
                .and_then(|r| time::format_display_opt(Some(r), tz)),
            "hardware_cctv_window": self.hardware_cctv_window,
            "hardware_cctv_window_display": self
                .hardware_cctv_window
                .as_deref()
                .map(|r| format_cctv_window_display(r, tz)),
            "hardware_last_sync": self.hardware_last_sync.as_deref().map(time::tanpa_fraksi),
            "hardware_last_sync_display": self
                .hardware_last_sync
                .as_deref()
                .and_then(|r| time::format_display_opt(Some(r), tz)),
            "pc_kode": pc.0,
            "pc_nama": pc.1,
            "pc_grup_id": pc.2,
            "pc_grup_nama": pc.3,
            "health": health,
        });
        if let (Some(m), Some(obj)) = (metric, out.as_object_mut()) {
            for k in [
                "cpu_usage",
                "cpu_temp",
                "gpu_temp",
                "total_ram",
                "nic_speed",
                "motherboard",
                "cpu_name",
                "gpu_name",
                "active_window",
            ] {
                if let Some(v) = m.get(k) {
                    obj.insert(k.to_string(), v.clone());
                }
            }
        }
        out
    }
}

fn format_cctv_window_display(raw: &str, tz: &str) -> String {
    let Some((dari, sampai)) = raw.split_once(" s/d ") else {
        return raw.to_string();
    };
    let sisi = |s: &str| {
        time::format_display_opt(Some(s), tz).unwrap_or_else(|| s.to_string())
    };
    format!("{} s/d {}", sisi(dari), sisi(sampai))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row() -> HardwareMonitor {
        HardwareMonitor {
            id: 1,
            pc_id: 1,
            cpu_usage: None,
            cpu_temp: None,
            gpu_temp: None,
            total_ram: None,
            nic_speed: None,
            motherboard: None,
            cpu_name: None,
            gpu_name: None,
            active_window: None,
            hardware_baseline: None,
            hardware_current_specs: None,
            hardware_mismatch: None,
            hardware_mismatch_desc: None,
            hardware_mismatch_time: Some("2026-12-23 08:30:00".into()),
            hardware_cctv_window: Some(
                "2026-12-23 08:30:00 s/d 2026-12-23 08:45:00".into(),
            ),
            hardware_last_sync: Some("2026-12-23 08:30:00".into()),
            last_update: Some("2026-12-23 08:30:00".into()),
        }
    }

    #[test]
    fn display_waktu_hardware_mengikuti_timezone() {
        let v = row().to_json(
            None,
            &serde_json::json!({"status":"normal"}),
            ("PC01", "PC 01", 1, "Grup"),
            "Asia/Makassar",
        );
        assert_eq!(v["last_update"], "2026-12-23 08:30:00");
        assert_eq!(v["last_update_display"], "23/12/2026 16:30 WITA");
        assert_eq!(v["hardware_mismatch_time_display"], "23/12/2026 16:30 WITA");
        assert_eq!(v["hardware_last_sync_display"], "23/12/2026 16:30 WITA");
        assert_eq!(
            v["hardware_cctv_window_display"],
            "23/12/2026 16:30 WITA s/d 23/12/2026 16:45 WITA"
        );
        assert_eq!(
            row().to_json(
                None,
                &serde_json::json!({}),
                ("PC01", "PC 01", 1, "Grup"),
                "Asia/Jakarta"
            )["last_update_display"],
            "23/12/2026 15:30 WIB"
        );
        assert_eq!(
            format_cctv_window_display("bukan waktu", "Asia/Makassar"),
            "bukan waktu"
        );
    }
}