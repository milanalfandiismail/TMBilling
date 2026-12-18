//! Pembersihan data lama dan optimasi VACUUM database.

use super::stats::ukuran_manusia;
use crate::middleware::auth::{admin_only, Kasir};
use crate::services::backup::backup_service as svc;
use crate::state::AppState;
use crate::utils::http;
use axum::{extract::State, response::Response};
use serde_json::json;
use std::sync::Arc;

/// Anti-tumpuk: hanya satu proses pembersihan database pada satu waktu.
struct PurgeGuard;

impl Drop for PurgeGuard {
    fn drop(&mut self) {
        PURGE_RUNNING.store(false, std::sync::atomic::Ordering::SeqCst);
    }
}

static PURGE_RUNNING: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

pub async fn purge_and_vacuum(
    State(st): State<Arc<AppState>>,
    k: Kasir,
    body: axum::body::Bytes,
) -> Response {
    if let Err(res) = admin_only(&k) {
        return res;
    }
    let data = http::parse_json(&body);
    let bulan = data
        .get("retention_months")
        .and_then(|v| v.as_i64())
        .unwrap_or(6);
    if !(1..=120).contains(&bulan) {
        return http::json(
            400,
            json!({"success": false, "error": "Batas bulan retensi tidak valid."}),
        );
    }
    if PURGE_RUNNING
        .compare_exchange(
            false,
            true,
            std::sync::atomic::Ordering::SeqCst,
            std::sync::atomic::Ordering::SeqCst,
        )
        .is_err()
    {
        return http::json(
            409,
            json!({"success": false, "error": "Pembersihan database sedang berjalan. Tunggu hingga selesai."}),
        );
    }
    let _purge_guard = PurgeGuard;
    let _guard = st.write().await;
    let batas = (chrono::Utc::now() - chrono::Duration::days(bulan * 30))
        .format("%Y-%m-%d %H:%M:%S")
        .to_string();
    let sebelum = std::fs::metadata(&st.cfg.db_path)
        .map(|m| m.len())
        .unwrap_or(0);
    let nama_backup = match svc::create_locked(&st, false).await {
        Ok(n) => n,
        Err(e) => return http::json(500, json!({"success": false, "error": e.to_string()})),
    };
    let daftar = [
        ("pc_process", "DELETE FROM pc_process WHERE last_update < ?"),
        ("pc_uptime_log", "DELETE FROM pc_uptime_log WHERE tanggal < ?"),
        ("maintenance_ticket", "DELETE FROM maintenance_ticket WHERE status IN ('SELESAI', 'DITOLAK') AND created_at < ?"),
        ("transaksi_menu", "DELETE FROM transaksi_menu WHERE tanggal < ?"),
        ("transaksi", "DELETE FROM transaksi WHERE dibuat_pada < ?"),
        ("sesi", "DELETE FROM sesi WHERE status = 'selesai' AND selesai_pada < ?"),
        ("shift_record", "DELETE FROM shift_record WHERE status = 'SELESAI' AND waktu_mulai < ?"),
    ];
    let mut tx = match st.pool.begin().await {
        Ok(tx) => tx,
        Err(e) => return http::json(500, json!({"success": false, "error": e.to_string()})),
    };
    let mut terhapus = serde_json::Map::new();
    for (nama, sql) in daftar {
        let n = match sqlx::query(sql).bind(&batas).execute(&mut *tx).await {
            Ok(r) => r.rows_affected(),
            Err(e) => return http::json(500, json!({"success": false, "error": e.to_string()})),
        };
        terhapus.insert(nama.to_string(), json!(n));
    }
    if let Err(e) = tx.commit().await {
        return http::json(500, json!({"success": false, "error": e.to_string()}));
    }
    drop(_guard);
    // Optimasi lokal dulu; backup di-upload setelah VACUUM agar handle file arsip
    // tidak mengganggu (SQLITE_BUSY) saat VACUUM menulis ulang database.
    let mut vacuum_hasil: Result<(), String> = Err("VACUUM belum dicoba".to_string());
    match st.pool.acquire().await {
        Ok(mut conn) => {
            let _ = sqlx::query("PRAGMA busy_timeout=10000")
                .execute(&mut *conn)
                .await;
            let _ = sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
                .execute(&mut *conn)
                .await;
            for percobaan in 1..=3u32 {
                match sqlx::query("VACUUM").execute(&mut *conn).await {
                    Ok(_) => {
                        crate::utils::logger::rec(
                            "admin",
                            "DB_VACUUM_ATTEMPT",
                            &format!("ok pada percobaan {percobaan}"),
                        );
                        vacuum_hasil = Ok(());
                        break;
                    }
                    Err(e) => {
                        let pesan = e.to_string();
                        crate::utils::logger::rec(
                            "admin",
                            "DB_VACUUM_ATTEMPT",
                            &format!("gagal percobaan {percobaan}: {pesan}"),
                        );
                        vacuum_hasil = Err(pesan);
                        if percobaan < 3 {
                            tokio::time::sleep(std::time::Duration::from_millis(500)).await;
                        }
                    }
                }
            }
            // Checkpoint pasca-VACUUM: ukuran file utama baru menyusut setelah WAL di-flush.
            if vacuum_hasil.is_ok() {
                let _ = sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
                    .execute(&mut *conn)
                    .await;
            }
        }
        Err(e) => {
            vacuum_hasil = Err(format!("gagal acquire koneksi: {e}"));
        }
    }
    let vacuum_ok = vacuum_hasil.is_ok();
    if let Err(e) = &vacuum_hasil {
        crate::utils::logger::rec("admin", "DB_VACUUM_FAILED", e);
    }
    svc::upload_named(&st, &nama_backup).await;
    let sesudah = std::fs::metadata(&st.cfg.db_path)
        .map(|m| m.len())
        .unwrap_or(0);
    crate::utils::logger::rec("admin", "DB_MAINTENANCE", &format!("Purge {bulan} bulan"));
    http::json(
        200,
        json!({
            "success": true,
            "message": "Pembersihan database dan optimasi VACUUM berhasil dieksekusi.",
            "retention_months": bulan,
            "cutoff_date": batas,
            "deleted_summary": terhapus,
            "backup_file": nama_backup,
            "vacuum_ok": vacuum_ok,
            "vacuum_error": vacuum_hasil.err(),
            "storage_stats": {
                "initial_size_bytes": sebelum,
                "final_size_bytes": sesudah,
                "initial_size_human": ukuran_manusia(sebelum),
                "final_size_human": ukuran_manusia(sesudah),
                "saved_space_human": ukuran_manusia(sebelum.saturating_sub(sesudah)),
            }
        }),
    )
}
