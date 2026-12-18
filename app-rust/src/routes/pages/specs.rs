use std::sync::Arc;

use axum::extract::State;
use axum::response::Response;
use serde_json::{json, Value};

use super::shared::{dasar, gabung, grup_json, halaman};
use crate::state::AppState;

fn parse_hw_json(baseline: &str, current: &str) -> Value {
    serde_json::from_str::<Value>(baseline)
        .ok()
        .filter(|v| v.is_object())
        .or_else(|| {
            serde_json::from_str::<Value>(current)
                .ok()
                .filter(|v| v.is_object())
        })
        .unwrap_or_else(|| json!({}))
}

fn hw_cpu_cores(hw: &Value) -> Value {
    hw.get("cpu")
        .and_then(|c| c.get("cores"))
        .or_else(|| hw.get("CpuCores"))
        .or_else(|| hw.get("cpu_cores"))
        .cloned()
        .filter(|v| !v.is_null())
        .unwrap_or(Value::Null)
}

fn hw_ram_sticks(hw: &Value) -> Vec<String> {
    let arr = hw
        .get("ram_sticks")
        .or_else(|| hw.get("RamSticks"))
        .and_then(Value::as_array);
    let Some(items) = arr else { return Vec::new() };
    items
        .iter()
        .filter_map(|v| {
            if let Some(s) = v.as_str() {
                Some(s.to_string())
            } else if v.is_object() {
                let cap = v
                    .get("capacity")
                    .or_else(|| v.get("Capacity"))
                    .and_then(Value::as_str)
                    .unwrap_or("");
                let mhz = v
                    .get("speed")
                    .or_else(|| v.get("Speed"))
                    .and_then(Value::as_str)
                    .unwrap_or("");
                let txt = format!("{cap} {mhz}").trim().to_string();
                if txt.is_empty() {
                    None
                } else {
                    Some(txt)
                }
            } else {
                None
            }
        })
        .collect()
}

fn teks_atau_belum(raw: &str) -> &str {
    let t = raw.trim();
    if t.is_empty() || t == "-" {
        "Belum Terkumpul"
    } else {
        t
    }
}

pub async fn specs(State(st): State<Arc<AppState>>) -> Response {
    let mut ctx = dasar(&st).await;
    let grup = grup_json(&st).await;
    type PcSpecRow = (
        i64,
        String,
        String,
        String,
        String,
        String,
        String,
        String,
        String,
    );
    let mut pc: Vec<PcSpecRow> = sqlx::query_as(
        "SELECT pc.id, pc.kode, COALESCE(g.nama,'reguler'), COALESCE(g.warna,'#3b82f6'),
                COALESCE(h.cpu_name,''), COALESCE(h.gpu_name,''), COALESCE(h.total_ram,''),
                COALESCE(h.hardware_baseline,''), COALESCE(h.hardware_current_specs,'')
         FROM pc LEFT JOIN grup g ON g.id = pc.grup_id
         LEFT JOIN hardware_monitor h ON h.pc_id = pc.id
         WHERE pc.aktif = 1",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    pc.sort_by_key(|p| crate::utils::helpers::natural_sort_key(&p.1));

    let groups: Vec<Value> = grup
        .as_array()
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .filter_map(|mut g| {
            let nama = g["nama"].as_str().unwrap_or("").to_string();
            let daftar: Vec<Value> = pc
                .iter()
                .filter(|p| p.2 == nama)
                .map(|p| {
                    json!({
                        "kode": p.1,
                        "aktif": true,
                        "hardware": {
                            "cpu_name": teks_atau_belum(&p.4),
                            "gpu_name": teks_atau_belum(&p.5),
                            "total_ram": teks_atau_belum(&p.6),
                        },
                    })
                })
                .collect();
            if daftar.is_empty() {
                return None;
            }
            g["pc_list"] = Value::Array(daftar.clone());
            g["sorted_pc_list"] = Value::Array(daftar);
            Some(g)
        })
        .collect();

    let mut katalog = serde_json::Map::new();
    for (id, kode, grup_nama, warna, cpu, gpu, ram, baseline, current) in &pc {
        let hw = parse_hw_json(baseline, current);
        katalog.insert(
            kode.clone(),
            json!({
                "kode": kode,
                "grup": {"nama": grup_nama, "warna": warna},
                "online": st.online.is_online(*id),
                "cpu": {"name": teks_atau_belum(cpu), "cores": hw_cpu_cores(&hw)},
                "gpu": {"name": teks_atau_belum(gpu)},
                "ram": {"total": teks_atau_belum(ram), "sticks": hw_ram_sticks(&hw)},
            }),
        );
    }
    let katalog = serde_json::to_string(&katalog).unwrap_or_else(|_| "{}".into());
    gabung(
        &mut ctx,
        json!({"groups": groups, "specs_catalog_json": katalog}),
    );
    halaman("public/specs/index.html", ctx, "")
}
