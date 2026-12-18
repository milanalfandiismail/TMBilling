use serde_json::json;

use crate::repositories::sesi as repo;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db, parse_dt};

use super::common::label;

/// Tutup semua sesi aktif lalu deteksi semuanya sebagai blackout (reset pasca padam).
pub async fn force_all_and_detect(st: &AppState, operator: &str) -> Result<(i64, i64), String> {
    let _guard = st.write().await;
    let now = now_db();
    let now_str = db_str(now);
    let daftar = repo::get_all_aktif(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    let mut tutup = 0;
    let mut deteksi = 0;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    for sesi in daftar {
        if matches!(sesi.tipe.as_str(), "guest" | "member") {
            let referensi = sesi
                .last_sync
                .as_deref()
                .and_then(parse_dt)
                .or_else(|| sesi.mulai_pada.as_deref().and_then(parse_dt))
                .unwrap_or(now);
            let sisa = sesi.hitung_sisa_pada(referensi);
            if sesi.tipe == "member" {
                if let Some(member_id) = sesi.member_id {
                    if let Err(e) =
                        sqlx::query("UPDATE member SET waktu_tersimpan = ? WHERE id = ?")
                            .bind(sisa)
                            .bind(member_id)
                            .execute(&mut *tx)
                            .await
                    {
                        tracing::warn!(error = %e, member_id, sesi_id = sesi.id, "gagal menyimpan waktu member saat force blackout");
                    }
                }
            }
            sqlx::query(
                "UPDATE sesi SET is_blackout_suspect = 1, is_blackout_resolved = 0, \
                 sisa_menit_saat_mati = ?, status = 'selesai', selesai_pada = ? WHERE id = ?",
            )
            .bind(sisa)
            .bind(db_str(referensi))
            .bind(sesi.id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;
            let user_id = crate::services::transaksi::user_id(&st.pool, operator).await;
            sqlx::query(
                "INSERT INTO transaksi (sesi_id, member_id, user_id, jenis, jumlah, menit, \
                 keterangan, dibuat_pada, is_refunded, operator) \
                 VALUES (?, ?, ?, 'tutup_sesi', 0, 0, ?, ?, 0, ?)",
            )
            .bind(sesi.id)
            .bind(sesi.member_id)
            .bind(user_id)
            .bind(format!("Force close blackout: {}", label(&sesi)))
            .bind(&now_str)
            .bind(operator)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;
            deteksi += 1;
        } else {
            sqlx::query(
                "UPDATE sesi SET status = 'selesai', selesai_pada = ?, is_afk = 0, \
                 afk_pin = NULL, afk_sejak = NULL WHERE id = ?",
            )
            .bind(&now_str)
            .bind(sesi.id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;
        }
        tutup += 1;
    }
    sqlx::query("UPDATE pc SET is_admin_mode = 0, last_activity = ?")
        .bind(&now_str)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "FORCE_CLOSE_ALL",
        &format!("Tutup:{tutup} | Deteksi:{deteksi}"),
        None,
        "",
        "",
        json!({"tutup": tutup, "deteksi": deteksi}),
    );
    Ok((tutup, deteksi))
}
