use super::inspect::{buka, daftar_tabel, hitung_baris};
use super::staging::token_path;
use crate::db::migrate;
use crate::services::backup::backup_service;
use crate::state::AppState;
use crate::utils::logger;
use anyhow::{anyhow, Result};
use serde_json::{json, Value};
use std::fs;

/// Timpa database aktif dengan isi berkas staging. Snapshot dibuat sebelum menyentuh apa pun.
pub async fn apply(st: &AppState, token: &str) -> Result<Value> {
    let path = token_path(st, token).ok_or_else(|| anyhow!("Token migrasi tidak valid"))?;
    let _g = st.write().await;
    backup_service::inspect_schema(&path).await?;
    let nama_safety = format!(
        "pre_import_{}.db",
        chrono::Local::now().format("%Y%m%d_%H%M%S")
    );
    let safety = backup_service::dir(st).join(&nama_safety);

    // Salin tabel berjalan di thread blocking dengan runtime sendiri, pola yang sama
    // dengan restore_live, agar future handler tetap Send.
    let pool = st.pool.clone();
    let db_path = st.cfg.db_path.clone();
    let backup_dir = st.cfg.backup_dir.clone();
    let sumber = path.clone();
    let (tables_imported, rows_imported) = tokio::task::spawn_blocking(move || {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()?;
        rt.block_on(async move {
            backup_service::snapshot(&pool, &safety).await?;
            let src = buka(&sumber).await?;
            let tabel = daftar_tabel(&src).await?;
            let rows = hitung_baris(&src, &tabel).await?;
            src.close().await;
            backup_service::salin_tabel(&pool, &sumber).await?;
            migrate::ensure_schema(&pool, &db_path, &backup_dir).await?;
            Ok::<_, anyhow::Error>((tabel.len(), rows))
        })
    })
    .await
    .map_err(|e| anyhow!("impor gagal dijalankan: {e}"))??;

    drop(_g);

    st.settings.invalidate();
    st.pc_network.invalidate();
    crate::services::dashboard::dashboard_service::invalidate_metrik();
    crate::services::settings::ip_whitelist::seed_defaults(st).await?;
    crate::services::auth::bootstrap::ensure_initial_admin(st).await?;
    logger::rec(
        "admin",
        "MIGRASI_DATABASE",
        &format!("Impor database dari token {token} ({rows_imported} baris)"),
    );
    if let Some(dir) = path.parent() {
        let _ = fs::remove_dir_all(dir);
    }
    Ok(json!({
        "message": "Migrasi database selesai",
        "tables_imported": tables_imported,
        "rows_imported": rows_imported,
        "safety_backup": nama_safety,
        "alembic": migrate::HEAD_REVISION,
    }))
}
