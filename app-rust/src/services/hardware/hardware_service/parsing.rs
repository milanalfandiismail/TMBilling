use serde_json::{Map, Value};

pub(super) fn metric_float(v: Option<&Value>, field: &str) -> Result<f64, String> {
    // Metrik yang tidak dikirim agent dianggap 0 (sama seperti Python), bukan galat.
    let raw = match v {
        None | Some(Value::Null) => 0.0,
        Some(Value::Number(n)) => n.as_f64().unwrap_or(f64::NAN),
        Some(Value::String(s)) if s.trim().is_empty() => 0.0,
        Some(Value::String(s)) => s.trim().parse::<f64>().unwrap_or(f64::NAN),
        _ => f64::NAN,
    };
    if !raw.is_finite() {
        return Err(format!("Metrik {field} tidak valid"));
    }
    Ok((raw * 10.0).round() / 10.0)
}

pub(super) fn text_of(data: &Map<String, Value>, keys: &[&str], default: &str) -> String {
    for k in keys {
        if let Some(v) = data.get(*k) {
            if !v.is_null() {
                return match v {
                    Value::String(s) => s.clone(),
                    other => other.to_string(),
                };
            }
        }
    }
    default.to_string()
}

fn serial_of(serials: &Map<String, Value>, key: &str) -> Option<String> {
    serials
        .get(key)
        .map(|v| match v {
            Value::String(s) => s.trim().to_string(),
            Value::Null => String::new(),
            other => other.to_string(),
        })
        .filter(|s| !s.is_empty())
}

fn kosong(serial: &str) -> bool {
    matches!(serial, "Unknown" | "" | "None" | "null")
}

fn gpu_generik(pnp: &str, nama: &str) -> bool {
    let p = pnp.to_lowercase();
    let n = nama.to_lowercase();
    if p.contains("root\\basicdisplay") {
        return true;
    }
    if n.contains("microsoft basic")
        || n.contains("basic display")
        || n.contains("standard vga")
        || n.contains("remote display")
    {
        return true;
    }
    kosong(&p) && kosong(&n)
}

pub(super) fn cctv_window(dari: &str, sampai: &str) -> String {
    format!("{dari} s/d {sampai}")
}

pub(super) fn detect_hardware_mismatch(
    base: &Map<String, Value>,
    serials: &Map<String, Value>,
    gpu_name: &str,
    in_grace: bool,
) -> Vec<String> {
    let mut reasons = Vec::new();
    for (key, label) in [
        ("MotherboardSerial", "Serial Motherboard"),
        ("CpuId", "Processor ID"),
    ] {
        let b = serial_of(base, key).unwrap_or_default();
        let c = serial_of(serials, key).unwrap_or_default();
        if !kosong(&b) {
            if kosong(&c) {
                if !in_grace {
                    reasons.push(format!(
                        "{label} hilang/tidak terdeteksi (sebelumnya '{b}')"
                    ));
                }
            } else if b != c {
                let ket = if key == "CpuId" {
                    format!("Processor ID berubah (dari '{b}' ke '{c}')")
                } else {
                    format!("Motherboard berubah (dari '{b}' ke '{c}')")
                };
                reasons.push(ket);
            }
        }
    }

    let b_pnp = serial_of(base, "GpuPnpId").unwrap_or_default();
    let c_pnp = serial_of(serials, "GpuPnpId").unwrap_or_default();
    let b_nama = serial_of(base, "GpuName").unwrap_or_default();
    let c_nama = serial_of(serials, "GpuName").unwrap_or_else(|| gpu_name.to_string());
    if !gpu_generik(&b_pnp, &b_nama) {
        if gpu_generik(&c_pnp, &c_nama) {
            if !in_grace {
                let prev = if !b_nama.is_empty() && b_nama != "Unknown" {
                    b_nama
                } else {
                    b_pnp
                };
                reasons.push(format!(
                    "GPU/VGA fisik dicopot atau hilang (sebelumnya '{prev}')"
                ));
            }
        } else if !kosong(&b_pnp) && !kosong(&c_pnp) && b_pnp != c_pnp {
            reasons.push("GPU/VGA ditukar (PNP Device ID berbeda)".into());
        }
    }

    if let Some(base_disks) = base.get("DiskSerials").and_then(|v| v.as_array()) {
        let base_set: Vec<String> = base_disks
            .iter()
            .filter_map(|v| v.as_str().map(str::to_string))
            .collect();
        let cur_set: Vec<String> = serials
            .get("DiskSerials")
            .and_then(|v| v.as_array())
            .map(|a| {
                a.iter()
                    .filter_map(|v| v.as_str().map(str::to_string))
                    .collect()
            })
            .unwrap_or_default();
        if !base_set.is_empty() {
            let hilang = base_set.iter().any(|d| !cur_set.contains(d));
            if hilang && (!in_grace || !cur_set.is_empty()) {
                reasons.push("Penyimpanan (SSD/HDD) dicopot/hilang".into());
            }
        }
    }
    reasons
}

pub(super) fn calculate_ram_pct(total_ram: &str, data: &Map<String, Value>) -> f64 {
    let used: f64 = data
        .get("ProcessList")
        .or_else(|| data.get("process_list"))
        .and_then(|v| v.as_array())
        .map(|list| {
            list.iter()
                .filter_map(|p| p.get("memory").or_else(|| p.get("Memory")))
                .filter_map(|v| v.as_f64())
                .sum()
        })
        .unwrap_or(0.0);
    let total = parse_gb(total_ram);
    if total <= 0.0 {
        return 0.0;
    }
    ((used / total) * 1000.0).round() / 10.0
}

fn parse_gb(v: &str) -> f64 {
    let s = v.trim().to_uppercase();
    s.trim_end_matches("GB")
        .trim()
        .parse::<f64>()
        .unwrap_or(0.0)
}
