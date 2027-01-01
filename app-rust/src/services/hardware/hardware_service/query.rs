use serde_json::{json, Value};

use crate::repositories::hardware as hw_repo;
use crate::state::AppState;
use crate::utils::{logger, time};

pub fn health(st: &AppState, pc_id: i64, metric: &Value) -> Value {
    let mut warnings: Vec<String> = Vec::new();
    let cpu_temp = metric
        .get("cpu_temp")
        .and_then(|v| v.as_f64())
        .unwrap_or(0.0);
    let gpu_temp = metric
        .get("gpu_temp")
        .and_then(|v| v.as_f64())
        .unwrap_or(0.0);
    if cpu_temp >= 85.0 {
        warnings.push(format!("CPU Overheat ({cpu_temp}°C)"));
    }
    if gpu_temp >= 85.0 {
        warnings.push(format!("GPU Overheat ({gpu_temp}°C)"));
    }
    let history = st.history.get(pc_id);
    if history.len() >= 3 {
        if history.iter().all(|h| h.cpu_usage >= 90.0) {
            warnings.push("CPU High Usage (>90%)".into());
        }
        if history.iter().all(|h| h.ram_usage_pct >= 90.0) {
            warnings.push("RAM High Usage (>90%)".into());
        }
    }
    if warnings.is_empty() {
        json!({"status": "normal", "message": "Optimal"})
    } else {
        json!({"status": "danger", "message": warnings.join("; ")})
    }
}

pub async fn list(st: &AppState) -> Result<Vec<Value>, String> {
    let rows = hw_repo::get_all(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    let pcs = crate::repositories::pc::get_all(&st.pool, false, None, None)
        .await
        .map_err(|e| e.to_string())?;
    let peta: std::collections::HashMap<i64, crate::models::pc::Pc> =
        pcs.into_iter().map(|p| (p.id, p)).collect();
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let mut out: Vec<Value> = Vec::new();
    for row in rows.iter() {
        let Some(pc) = peta.get(&row.pc_id) else {
            continue;
        };
        let nama = pc.nama.clone().unwrap_or_else(|| "Unknown".into());
        let gid = pc.grup_id.unwrap_or(0);
        let grup = pc.grup_nama.clone().unwrap_or_else(|| "Unknown".into());
        let metric = st.metrics.get(row.pc_id);
        let health = health(st, row.pc_id, &metric.clone().unwrap_or_else(|| json!({})));
        out.push(row.to_json(metric.as_ref(), &health, (&pc.kode, &nama, gid, &grup), &tz));
    }
    out.sort_by_key(|v| {
        (
            v.get("pc_grup_id").and_then(|x| x.as_i64()).unwrap_or(0),
            crate::utils::helpers::natural_sort_key(
                v.get("pc_kode").and_then(|x| x.as_str()).unwrap_or(""),
            ),
        )
    });
    Ok(out)
}

pub async fn one(st: &AppState, pc_id: i64) -> Result<Value, String> {
    let row = hw_repo::get_by_pc_id(&st.pool, pc_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Hardware tidak ditemukan")?;
    let pc = hw_repo::pc_meta(&st.pool, pc_id)
        .await
        .ok()
        .flatten()
        .unwrap_or(("Unknown".into(), "Unknown".into(), 0, "Unknown".into()));
    let metric = st.metrics.get(pc_id);
    let health = health(st, pc_id, &metric.clone().unwrap_or_else(|| json!({})));
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    Ok(row.to_json(metric.as_ref(), &health, (&pc.0, &pc.1, pc.2, &pc.3), &tz))
}

pub async fn delete(st: &AppState, hardware_id: i64, operator: &str) -> Result<String, String> {
    let row = hw_repo::get_by_id(&st.pool, hardware_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Data hardware monitor tidak ditemukan")?;
    let kode = hw_repo::pc_meta(&st.pool, row.pc_id)
        .await
        .ok()
        .flatten()
        .map(|p| p.0)
        .unwrap_or_else(|| "Unknown".into());
    st.metrics.forget(row.pc_id);
    let _guard = st.write().await;
    hw_repo::delete_by_id(&st.pool, hardware_id)
        .await
        .map_err(|e| e.to_string())?;
    logger::rec(
        operator,
        "HAPUS_MONITOR",
        &format!("Data hardware monitor PC {kode} dihapus manual oleh kasir"),
    );
    Ok(kode)
}

pub async fn update_baseline(st: &AppState, pc_id: i64, operator: &str) -> Result<String, String> {
    let row = hw_repo::get_by_pc_id(&st.pool, pc_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Data hardware monitor tidak ditemukan")?;
    let specs = row
        .hardware_current_specs
        .clone()
        .ok_or("Belum ada data telemetry yang masuk dari PC ini untuk dijadikan baseline")?;
    let now = time::db_str(time::now_db());
    let _guard = st.write().await;
    let k = hw_repo::Keamanan {
        baseline: Some(&specs),
        current_specs: Some(&specs),
        mismatch: false,
        desc: None,
        mismatch_time: None,
        cctv_window: None,
        last_sync: Some(&now),
    };
    hw_repo::set_keamanan(&st.pool, row.id, &k)
        .await
        .map_err(|e| e.to_string())?;
    let kode = hw_repo::pc_meta(&st.pool, pc_id)
        .await
        .ok()
        .flatten()
        .map(|p| p.0)
        .unwrap_or_else(|| "Unknown".into());
    logger::rec(
        operator,
        "UPDATE_BASELINE",
        &format!("Baseline hardware PC {kode} diperbarui"),
    );
    Ok(kode)
}

pub async fn processes(
    st: &AppState,
    pc_id: i64,
) -> Result<(Vec<Value>, i64, Option<String>), String> {
    let mem = st.processes.get(pc_id);
    let rows = match &mem {
        Some((list, _)) => list.clone(),
        None => hw_repo::processes(&st.pool, pc_id)
            .await
            .map_err(|e| e.to_string())?,
    };
    let mem_ts = st.processes.last_updated(pc_id);
    let db_ts = hw_repo::last_update(&st.pool, pc_id)
        .await
        .ok()
        .flatten()
        .and_then(|v| time::parse_dt(&v))
        .map(|d| d.and_utc().timestamp_millis())
        .unwrap_or(0);
    let stamp = mem_ts.max(db_ts);
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let label = if stamp > 0 {
        chrono::DateTime::from_timestamp_millis(stamp).map(|d| {
            d.with_timezone(&time::tz(&tz))
                .format("%d/%m/%Y %H:%M")
                .to_string()
        })
    } else {
        None
    };
    Ok((rows, stamp, label))
}
