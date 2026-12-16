use serde_json::{json, Value};

use crate::repositories::sesi as repo;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{day_range_utc, parse_dt, today_local};

pub async fn audit_list(st: &AppState, date: Option<&str>) -> Result<Value, String> {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let range = match date.map(str::trim).filter(|d| !d.is_empty()) {
        Some(raw) => {
            let hari = chrono::NaiveDate::parse_from_str(raw, "%Y-%m-%d")
                .map_err(|_| "Format tanggal tidak valid".to_string())?;
            Some(day_range_utc(hari, &tz))
        }
        None => None,
    };
    let daftar = repo::blackout_audit_list(&st.pool, range)
        .await
        .map_err(|e| e.to_string())?;
    let items: Vec<Value> = daftar.iter().map(|s| s.to_json_audit(&tz)).collect();
    Ok(json!({"data": items, "total": items.len()}))
}

pub async fn audit_dates(st: &AppState) -> Vec<String> {
    let mentah = match repo::blackout_audit_dates(&st.pool).await {
        Ok(v) => v,
        Err(e) => {
            tracing::warn!(error = %e, "gagal membaca tanggal audit blackout");
            Vec::new()
        }
    };
    let tz_name = crate::services::settings::settings_service::active_timezone(st).await;
    let mut hasil: Vec<String> = mentah
        .iter()
        .filter_map(|s| parse_dt(s))
        .map(|dt| {
            chrono::DateTime::<chrono::Utc>::from_naive_utc_and_offset(dt, chrono::Utc)
                .with_timezone(&crate::utils::time::tz(&tz_name))
                .format("%Y-%m-%d")
                .to_string()
        })
        .collect();
    hasil.sort();
    hasil.dedup();
    hasil.reverse();
    hasil
}

pub async fn clear_resolved(
    st: &AppState,
    date: Option<&str>,
    operator: &str,
) -> Result<(String, u64), String> {
    let _guard = st.write().await;
    let raw = date.map(str::trim).filter(|d| !d.is_empty()).unwrap_or("");
    if raw.is_empty() {
        return Err("Pilih tanggal terlebih dahulu".into());
    }
    let hari = chrono::NaiveDate::parse_from_str(raw, "%Y-%m-%d")
        .map_err(|_| "Format tanggal tidak valid".to_string())?;
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let (start, end) = day_range_utc(hari, &tz);
    let jumlah = repo::delete_resolved_blackout(&st.pool, &start, &end)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "BLACKOUT_CLEAR",
        &format!("{jumlah} record dihapus ({raw})"),
        None,
        "",
        "",
        json!({"date": raw, "total": jumlah}),
    );
    Ok((raw.to_string(), jumlah))
}

/// Tanggal hari ini menurut zona waktu setting (dipakai route `/clear` default).
pub async fn hari_ini(st: &AppState) -> String {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    today_local(&tz).format("%Y-%m-%d").to_string()
}
