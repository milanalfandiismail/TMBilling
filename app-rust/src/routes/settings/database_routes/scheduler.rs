//! Status, restart, konfigurasi scheduler dan flush uptime.

use crate::middleware::auth::{admin_only, Kasir};
use crate::services::settings::settings_service as settings;
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

/// Status scheduler: bukti proses hidup, bukan detail job.
pub async fn scheduler_status(k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    http::json(
        200,
        json!({
            "success": true,
            "running": true,
            "tick_seconds": crate::scheduler::TICK_SECONDS,
        }),
    )
}

pub async fn scheduler_restart(k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    http::json(
        200,
        json!({"success": true, "message": "Scheduler berjalan dengan interval 60 detik"}),
    )
}

/// Flush delta uptime dari RAM ke `pc_uptime_log` tanpa menunggu tick berikutnya.
pub async fn uptime_flush(State(st): State<Arc<AppState>>, k: Kasir) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let tz = settings::active_timezone(&st).await;
    let tanggal = crate::utils::time::today_local(&tz)
        .format("%Y-%m-%d")
        .to_string();
    let _guard = st.write().await;
    let delta: Vec<(i64, i64, i64)> = st
        .uptime
        .drain()
        .into_iter()
        .map(|(id, acc)| (id, acc.online, acc.billing))
        .collect();
    let jumlah = delta.len();
    match crate::repositories::uptime::flush(&st.pool, &tanggal, &delta).await {
        Ok(_) => {
            st.uptime.cleanup_stale_ticks(chrono::Utc::now().timestamp(), 3600);
            http::json(
                200,
                json!({"success": true, "message": format!("{jumlah} PC di-flush ke log uptime")}),
            )
        }
        Err(e) => http::json(500, json!({"success": false, "error": e.to_string()})),
    }
}

/// Simpan interval scheduler (detik) ke pengaturan.
pub async fn scheduler_update(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = http::parse_json(&body);

    // Bentuk lama (interval tick scheduler) tetap dilayani.
    if let Some(detik) = data
        .get("interval_seconds")
        .or_else(|| data.get("interval"))
        .and_then(|v| v.as_i64())
    {
        if !(5..=3600).contains(&detik) {
            return http::json(
                400,
                json!({"success": false, "error": "Interval harus antara 5 dan 3600 detik"}),
            );
        }
        return match crate::services::settings::settings_service::set(
            &st,
            "scheduler_interval_seconds",
            &detik.to_string(),
        )
        .await
        {
            Ok(_) => http::json(
                200,
                json!({"success": true, "message": format!("Interval scheduler diset {detik} detik")}),
            ),
            Err(e) => http::json(500, json!({"success": false, "error": e.to_string()})),
        };
    }

    let angka = |kunci: &str| {
        data.get(kunci).and_then(|v| {
            v.as_i64()
                .or_else(|| v.as_str().and_then(|s| s.trim().parse().ok()))
        })
    };
    let satuan = |kunci: &str| data.get(kunci).and_then(|v| v.as_str()).map(str::to_string);

    let Some(backup_value) = angka("backup_value") else {
        return http::json(
            400,
            json!({"success": false, "error": "backup_value dan backup_unit wajib diisi"}),
        );
    };
    let Some(backup_unit) = satuan("backup_unit") else {
        return http::json(
            400,
            json!({"success": false, "error": "backup_value dan backup_unit wajib diisi"}),
        );
    };
    let Some(cleanup_value) = angka("cleanup_value") else {
        return http::json(
            400,
            json!({"success": false, "error": "cleanup_value dan cleanup_unit wajib diisi"}),
        );
    };
    let Some(cleanup_unit) = satuan("cleanup_unit") else {
        return http::json(
            400,
            json!({"success": false, "error": "cleanup_value dan cleanup_unit wajib diisi"}),
        );
    };
    let Some(screenshot_value) = angka("screenshot_value") else {
        return http::json(
            400,
            json!({"success": false, "error": "screenshot_value dan screenshot_unit wajib diisi"}),
        );
    };
    let Some(screenshot_unit) = satuan("screenshot_unit") else {
        return http::json(
            400,
            json!({"success": false, "error": "screenshot_value dan screenshot_unit wajib diisi"}),
        );
    };
    let screenshot_enabled = data
        .get("screenshot_enabled")
        .map(|v| match v {
            serde_json::Value::Bool(b) => *b,
            serde_json::Value::String(s) => s == "1" || s.eq_ignore_ascii_case("true"),
            _ => false,
        })
        .unwrap_or(false);

    if backup_value < 1 || cleanup_value < 1 || screenshot_value < 1 {
        return http::json(
            400,
            json!({"success": false, "error": "Nilai interval minimal 1"}),
        );
    }
    let unit_valid = ["detik", "menit", "jam", "hari", "minggu", "bulan"];
    for u in [&backup_unit, &cleanup_unit, &screenshot_unit] {
        if !unit_valid.contains(&u.as_str()) {
            return http::json(
                400,
                json!({"success": false, "error": format!("Unit tidak valid. Gunakan: {}", unit_valid.join(", "))}),
            );
        }
    }

    let pasangan = [
        ("auto_backup_value", backup_value.to_string()),
        ("auto_backup_unit", backup_unit),
        ("auto_cleanup_value", cleanup_value.to_string()),
        ("auto_cleanup_unit", cleanup_unit),
        (
            "screenshot_auto_enabled",
            if screenshot_enabled {
                "1".to_string()
            } else {
                "0".to_string()
            },
        ),
        ("screenshot_auto_value", screenshot_value.to_string()),
        ("screenshot_auto_unit", screenshot_unit),
    ];
    for (kunci, nilai) in pasangan {
        if let Err(e) = crate::services::settings::settings_service::set(&st, kunci, &nilai).await {
            return http::json(500, json!({"success": false, "error": e.to_string()}));
        }
    }
    http::json(
        200,
        json!({"success": true, "message": "Konfigurasi scheduler berhasil disimpan"}),
    )
}
