use serde_json::{Map, Value};

use crate::repositories::hardware as hw_repo;
use crate::state::AppState;
use crate::utils::logger;

use super::parsing::{cctv_window, detect_hardware_mismatch};

pub(super) async fn sync_hardware_security(
    st: &AppState,
    pc: &crate::models::pc::Pc,
    obj: &Map<String, Value>,
    metrik: &hw_repo::Metrik<'_>,
    gpu_name: &str,
    now: &str,
) -> Result<(), (u16, String)> {
    let _guard = st.write().await;
    let row = hw_repo::get_by_pc_id(&st.pool, pc.id)
        .await
        .map_err(|e| (500, e.to_string()))?;

    let serials_obj = obj
        .get("HardwareSerials")
        .or_else(|| obj.get("hardware_serials"))
        .and_then(|v| v.as_object());

    let Some(r) = row.as_ref() else {
        let id = hw_repo::insert_row(&st.pool, pc.id, metrik)
            .await
            .map_err(|e| (500, e.to_string()))?;
        let specs = serials_obj.map(|s| serde_json::to_string(s).unwrap_or_else(|_| "{}".into()));
        let keamanan = hw_repo::Keamanan {
            baseline: specs.as_deref(),
            current_specs: specs.as_deref(),
            mismatch: false,
            desc: None,
            mismatch_time: None,
            cctv_window: None,
            last_sync: Some(now),
        };
        return hw_repo::set_keamanan(&st.pool, id, &keamanan)
            .await
            .map_err(|e| (500, e.to_string()));
    };

    hw_repo::update_metrics(&st.pool, r.id, metrik)
        .await
        .map_err(|e| (500, e.to_string()))?;

    let Some(serials) = serials_obj else {
        return Ok(());
    };

    let specs = serde_json::to_string(serials).unwrap_or_else(|_| "{}".into());
    let baseline: Option<Value> = r
        .hardware_baseline
        .as_ref()
        .and_then(|b| serde_json::from_str(b).ok());
    let reasons = baseline
        .as_ref()
        .and_then(|b| b.as_object())
        .map(|base| detect_hardware_mismatch(base, serials, gpu_name, false))
        .unwrap_or_default();

    let sudah_mismatch = r.hardware_mismatch.unwrap_or(false);
    let baseline_ref = r.hardware_baseline.as_deref().or(Some(&specs));

    if !reasons.is_empty() && sudah_mismatch {
        return Ok(());
    }

    let (mismatch, desc, mismatch_time, window, last_sync) = if !reasons.is_empty() {
        let desc = reasons.join("; ");
        let win = cctv_window(now, now);
        logger::rec(
            "system",
            "HARDWARE_ALERT",
            &format!("PC {} terdeteksi mismatch: {desc} ({win})", pc.kode),
        );
        (
            true,
            Some(desc),
            Some(now),
            Some(win),
            r.hardware_last_sync.as_deref(),
        )
    } else if sudah_mismatch {
        (false, None, None, None, Some(now))
    } else {
        (false, None, None, None, r.hardware_last_sync.as_deref())
    };

    let keamanan = hw_repo::Keamanan {
        baseline: baseline_ref,
        current_specs: Some(&specs),
        mismatch,
        desc: desc.as_deref(),
        mismatch_time,
        cctv_window: window.as_deref(),
        last_sync,
    };
    hw_repo::set_keamanan(&st.pool, r.id, &keamanan)
        .await
        .map_err(|e| (500, e.to_string()))
}
