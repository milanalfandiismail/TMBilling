use chrono::Duration;
use serde_json::json;

use crate::repositories::sesi as repo;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db, parse_dt};

/// Tutup sesi yang waktunya habis (heartbeat masih segar ≤120 detik).
pub async fn cleanup_expired(st: &AppState) -> i64 {
    let _guard = st.write().await;
    let now = now_db();
    let mut count = 0;
    let daftar = repo::get_all_aktif(&st.pool).await.unwrap_or_default();
    // Grace: minimal 1 menit toleransi sebelum auto-close untuk sesi yang baru lewat batas
    let ambang_kadaluarsa = now - Duration::seconds(60);
    for sesi in daftar {
        if sesi.tipe == "admin" {
            continue;
        }
        if let Some(sync) = sesi.last_sync.as_deref().and_then(parse_dt) {
            if (now - sync).num_seconds() > 120 {
                continue;
            }
        }
        let basis = crate::services::sesi::sisa::BasisSisa {
            tipe: &sesi.tipe,
            mulai_pada: sesi.mulai_pada.as_deref(),
            selesai_pada: sesi.selesai_pada.as_deref(),
            waktu_mulai_sesi: sesi.waktu_mulai_sesi.as_deref(),
            durasi_beli_menit: sesi.durasi_beli_menit,
            menit_pause_total: sesi.menit_pause_total,
            waktu_tersimpan_awal: sesi.waktu_tersimpan_awal,
            member_waktu_tersimpan: None,
        };
        if crate::services::sesi::sisa::hitung_sisa_pada(&basis, ambang_kadaluarsa) > 0 {
            continue;
        }
        match super::tutup::tutup_locked(st, sesi.id, "system").await {
            Ok(_) => count += 1,
            Err(e) => {
                tracing::warn!(error = %e, sesi_id = sesi.id, "gagal menutup sesi kadaluarsa")
            }
        }
    }
    count
}

/// Reset mode admin pada PC yang heartbeat-nya sudah mati.
pub async fn cleanup_inactive_admin_sessions(st: &AppState) -> u64 {
    let _guard = st.write().await;
    let daftar: Vec<i64> = sqlx::query_scalar("SELECT id FROM pc WHERE is_admin_mode = 1")
        .fetch_all(&st.pool)
        .await
        .unwrap_or_default();
    let mut count = 0;
    for pc_id in daftar {
        if st.online.is_online(pc_id) {
            continue;
        }
        if let Err(e) = sqlx::query("UPDATE pc SET is_admin_mode = 0 WHERE id = ?")
            .bind(pc_id)
            .execute(&st.pool)
            .await
        {
            tracing::warn!(error = %e, pc_id, "gagal mereset mode admin PC");
        }
        if let Err(e) = sqlx::query(
            "UPDATE sesi SET status = 'selesai', selesai_pada = ?, is_afk = 0 \
             WHERE pc_id = ? AND tipe = 'admin' AND status = 'aktif'",
        )
        .bind(db_str(now_db()))
        .bind(pc_id)
        .execute(&st.pool)
        .await
        {
            tracing::warn!(error = %e, pc_id, "gagal menutup sesi admin tidak aktif");
        }
        count += 1;
    }
    if count > 0 {
        logger::audit_json(
            "system",
            "CLEANUP",
            &format!("Reset {count} PC dari mode Admin (Idle timeout)"),
            None,
            "",
            "",
            json!({"pc": count}),
        );
    }
    count
}
