use serde_json::{json, Value};

use crate::repositories::{hardware as hw_repo, pc as pc_repo};
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::time;

use super::parsing::{calculate_ram_pct, metric_float, text_of};
use super::security::sync_hardware_security;

pub struct Hasil {
    pub kode: String,
    pub polling: i64,
}

pub async fn process_metric(
    st: &AppState,
    client_ip: &str,
    data: &Value,
) -> Result<Hasil, (u16, String)> {
    let obj = data
        .as_object()
        .ok_or((400, "No JSON payload provided".to_string()))?;

    let pc = resolve_pc(st, client_ip).await?;
    let cpu_usage = metric_float(obj.get("CpuUsage").or_else(|| obj.get("cpu_usage")), "CPU")
        .map_err(|e| (400, e))?;
    let cpu_temp = metric_float(
        obj.get("CpuTemp").or_else(|| obj.get("cpu_temp")),
        "CPU temp",
    )
    .map_err(|e| (400, e))?;
    let gpu_temp = metric_float(
        obj.get("GpuTemp").or_else(|| obj.get("gpu_temp")),
        "GPU temp",
    )
    .map_err(|e| (400, e))?;
    let total_ram = text_of(obj, &["TotalRam", "total_ram"], "Unknown");
    let nic_speed = text_of(obj, &["NicSpeed", "nic_speed"], "Unknown");
    let motherboard = text_of(obj, &["Motherboard", "motherboard"], "Unknown");
    let cpu_name = text_of(obj, &["CpuName", "cpu_name"], "Unknown");
    let gpu_name = text_of(obj, &["GpuName", "gpu_name"], "Unknown");
    let active_window = text_of(obj, &["ActiveWindow", "active_window"], "");

    if !st.online.is_online(pc.id) {
        st.online.touch(pc.id);
    }

    if let Some(list) = obj
        .get("ProcessList")
        .or_else(|| obj.get("process_list"))
        .and_then(|v| v.as_array())
    {
        sync_processes(st, pc.id, list).await;
    }

    let ram_pct = calculate_ram_pct(&total_ram, obj);
    st.history.push(pc.id, cpu_usage, ram_pct, 3);
    st.uptime
        .heartbeat(pc.id, false, time::now_db().and_utc().timestamp());

    let metrik = hw_repo::Metrik {
        cpu_usage,
        cpu_temp,
        gpu_temp,
        total_ram: &total_ram,
        nic_speed: &nic_speed,
        motherboard: &motherboard,
        cpu_name: &cpu_name,
        gpu_name: &gpu_name,
        active_window: &active_window,
    };

    let now = time::db_str(time::now_db());
    sync_hardware_security(st, &pc, obj, &metrik, &gpu_name, &now).await?;

    st.metrics.set(
        pc.id,
        json!({
            "cpu_usage": cpu_usage,
            "cpu_temp": cpu_temp,
            "gpu_temp": gpu_temp,
            "total_ram": total_ram,
            "nic_speed": nic_speed,
            "motherboard": motherboard,
            "cpu_name": cpu_name,
            "gpu_name": gpu_name,
            "active_window": active_window,
        }),
    );

    Ok(Hasil {
        kode: pc.kode,
        polling: settings_service::client_polling_interval(st).await,
    })
}

async fn resolve_pc(
    st: &AppState,
    client_ip: &str,
) -> Result<crate::models::pc::Pc, (u16, String)> {
    if let Ok(Some(meta)) = st.pc_network.resolve(&st.pool, client_ip, None).await {
        if let Ok(Some(pc)) = pc_repo::get_by_id(&st.pool, meta.id).await {
            return Ok(pc);
        }
    }
    match pc_repo::find_by_ip(&st.pool, client_ip).await {
        Ok(Some(p)) => {
            st.pc_network.invalidate();
            Ok(p)
        }
        _ => Err((
            404,
            format!("PC dengan IP '{client_ip}' belum terdaftar di database kasir."),
        )),
    }
}

async fn sync_processes(st: &AppState, pc_id: i64, list: &[Value]) {
    let rows: Vec<(String, String)> = list
        .iter()
        .filter_map(|p| {
            let name = p
                .get("name")
                .or_else(|| p.get("Name"))?
                .as_str()?
                .to_string();
            let title = p
                .get("title")
                .or_else(|| p.get("Title"))
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            Some((name, title))
        })
        .collect();
    let mut nama_db = hw_repo::process_names(&st.pool, pc_id)
        .await
        .unwrap_or_default();
    let mut nama_baru: Vec<String> = rows.iter().map(|(n, _)| n.clone()).collect();
    nama_db.sort();
    nama_baru.sort();
    if nama_db != nama_baru {
        let _guard = st.write().await;
        let _ = hw_repo::replace_processes(&st.pool, pc_id, &rows).await;
    }
    let stamp = time::now_db().and_utc().timestamp_millis();
    st.processes.set(
        pc_id,
        rows.iter()
            .map(|(n, t)| json!({"name": n, "title": t, "last_update": time::db_str(time::now_db())}))
            .collect(),
        stamp,
    );
}
