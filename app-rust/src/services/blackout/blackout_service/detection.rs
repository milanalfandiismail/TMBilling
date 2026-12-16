use chrono::Duration;
use serde_json::json;

use crate::repositories::sesi as repo;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db, parse_dt};

use super::common::threshold_default;

/// Tandai sesi yang heartbeat-nya lewat threshold sebagai suspect blackout.
pub async fn deteksi(st: &AppState, menit_threshold: Option<i64>) -> Result<i64, String> {
    let _guard = st.write().await;
    let threshold = menit_threshold.unwrap_or_else(threshold_default);
    let now = now_db();
    let batas = db_str(now - Duration::minutes(threshold));
    let kandidat = repo::stale_aktif(&st.pool, &batas)
        .await
        .map_err(|e| e.to_string())?;
    let mut total = 0;
    for kandidat in kandidat {
        // Baca ulang: heartbeat bisa masuk di antara query dan update.
        let Some(sesi) = repo::get_aktif_by_id(&st.pool, kandidat.id)
            .await
            .map_err(|e| e.to_string())?
        else {
            continue;
        };
        // Sesi admin tidak pernah masuk blackout (konsisten dengan cleanup_expired).
        if sesi.tipe == "admin" {
            continue;
        }
        if sesi.is_blackout_suspect {
            continue;
        }
        if let Some(sync) = sesi.last_sync.as_deref().and_then(parse_dt) {
            if sync >= now - Duration::minutes(threshold) {
                continue;
            }
        }
        let sisa_dashboard = sesi.sisa_menit(now);
        let referensi = sesi
            .last_sync
            .as_deref()
            .and_then(parse_dt)
            .or_else(|| sesi.mulai_pada.as_deref().and_then(parse_dt))
            .unwrap_or(now);
        let sisa_audit = sesi.hitung_sisa_pada(referensi);

        let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
        if sesi.tipe == "member" {
            if let Some(member_id) = sesi.member_id {
                if let Err(e) = sqlx::query("UPDATE member SET waktu_tersimpan = ? WHERE id = ?")
                    .bind(sisa_audit)
                    .bind(member_id)
                    .execute(&mut *tx)
                    .await
                {
                    tracing::warn!(error = %e, member_id, sesi_id = sesi.id, "gagal menyimpan waktu member saat deteksi blackout");
                }
            }
        }
        sqlx::query(
            "UPDATE sesi SET is_blackout_suspect = 1, is_blackout_resolved = 0, \
             sisa_menit_saat_mati = ?, status = 'selesai', selesai_pada = ? WHERE id = ?",
        )
        .bind(sisa_audit)
        .bind(db_str(referensi))
        .bind(sesi.id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
        tx.commit().await.map_err(|e| e.to_string())?;

        total += 1;
        logger::audit_json(
            "system",
            "BLACKOUT_DETECT",
            &format!(
                "#{} | Dash: {}m | Audit: {}m",
                sesi.id, sisa_dashboard, sisa_audit
            ),
            None,
            "",
            "",
            json!({
                "sesi_id": sesi.id,
                "pc_kode": sesi.pc_kode,
                "sisa_dashboard": sisa_dashboard,
                "sisa_audit": sisa_audit,
                "tipe": sesi.tipe,
            }),
        );
    }
    if total > 0 {
        logger::audit_json(
            "system",
            "BLACKOUT_DETECT",
            &format!("{total} sesi terdeteksi blackout"),
            None,
            "",
            "",
            json!({"total": total}),
        );
    }
    Ok(total)
}
