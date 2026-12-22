use crate::repositories::pc as pc_repo;
use crate::state::AppState;
use crate::utils::logger;
use serde_json::json;

pub async fn archive(st: &AppState, id: i64, operator: &str) -> Result<String, String> {
    let pc = pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak ditemukan")?;
    let _guard = st.write().await;
    if pc_repo::count_aktif_sesi(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        > 0
    {
        return Err(format!(
            "PC {} tidak dapat diarsipkan karena sedang digunakan dalam sesi aktif.",
            pc.kode
        ));
    }
    sqlx::query("UPDATE pc SET aktif = 0 WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    st.pc_network.invalidate();
    logger::audit_json(
        operator,
        "ARSIP_PC",
        &format!("PC:{} diarsipkan", pc.kode),
        None,
        "",
        "",
        json!({"kode": pc.kode, "pc_id": id}),
    );
    Ok(format!("PC {} diarsipkan", pc.kode))
}

pub async fn restore(st: &AppState, id: i64, operator: &str) -> Result<String, String> {
    let pc = pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak ditemukan")?;
    if pc.active() {
        return Err("PC tidak dalam arsip".into());
    }
    let _guard = st.write().await;
    sqlx::query("UPDATE pc SET aktif = 1 WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    st.pc_network.invalidate();
    logger::audit_json(
        operator,
        "RESTORE_PC",
        &format!("PC:{} dipulihkan dari arsip", pc.kode),
        None,
        "",
        "",
        json!({"kode": pc.kode, "pc_id": id}),
    );
    Ok(format!("PC {} dipulihkan", pc.kode))
}

/// Hapus (soft delete): PC dinonaktifkan agar riwayat sesi, maintenance, uptime, hardware, dan proses dipertahankan.
pub async fn delete(st: &AppState, id: i64, operator: &str) -> Result<String, String> {
    let pc = pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak ditemukan")?;
    let _guard = st.write().await;
    if pc_repo::count_aktif_sesi(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        > 0
    {
        return Err(format!(
            "PC {} tidak dapat dihapus karena sedang digunakan dalam sesi aktif. Harap selesaikan sesi terlebih dahulu.",
            pc.kode
        ));
    }
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    for sql in [
        "UPDATE sesi SET pc_id = NULL WHERE pc_id = ?",
        "DELETE FROM pc_uptime_log WHERE pc_id = ?",
        "DELETE FROM hardware_monitor WHERE pc_id = ?",
        "DELETE FROM pc_process WHERE pc_id = ?",
        "DELETE FROM maintenance_ticket WHERE pc_id = ?",
        "DELETE FROM pc WHERE id = ?",
    ] {
        sqlx::query(sql)
            .bind(id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;
    }
    tx.commit().await.map_err(|e| e.to_string())?;
    st.pc_network.invalidate();
    st.online.forget(id);
    st.metrics.forget(id);
    st.processes.forget(id);
    st.history.forget(id);
    st.uptime.remove_pc(id);
    st.commands.regular.clear(id);
    st.commands.fast.clear(id);
    let shot = st
        .cfg
        .root
        .join("instance/uploads/screenshots")
        .join(format!("{}.png", pc.kode));
    let _ = std::fs::remove_file(shot);
    logger::audit_json(
        operator,
        "HAPUS_PC",
        &format!(
            "PC:{} dihapus permanen beserta seluruh dependensinya",
            pc.kode
        ),
        None,
        "",
        "",
        json!({"kode": pc.kode, "pc_id": id}),
    );
    Ok(format!("PC {} berhasil dihapus", pc.kode))
}

/// Matikan mode admin paksa; sesi admin/guest ditutup tanpa nota transaksi.
pub async fn reset_admin_mode(st: &AppState, id: i64, operator: &str) -> Result<(), String> {
    let pc = pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak ditemukan")?;
    let _guard = st.write().await;
    sqlx::query("UPDATE pc SET is_admin_mode = 0 WHERE id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    // Tutup lewat service agar nota `tutup_sesi` (Rp0) dan uptime tercatat, seperti Python.
    let sesi_aktif: Option<(i64, Option<String>)> = sqlx::query_as(
        "SELECT id, tipe FROM sesi WHERE pc_id = ? AND status = 'aktif' ORDER BY id DESC LIMIT 1",
    )
    .bind(id)
    .fetch_optional(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    if let Some((sesi_id, tipe)) = sesi_aktif {
        let tipe = tipe.unwrap_or_default();
        if tipe == "admin" || tipe == "guest" {
            crate::services::sesi::sesi_service::tutup_locked(st, sesi_id, operator).await?;
        }
    }
    // Client kembali ke kiosk segera.
    st.commands.regular.push(id, "lock");
    st.pc_network.invalidate();
    logger::audit_json(
        operator,
        "RESET_ADMIN",
        &format!("Mode Admin PC {} dimatikan paksa", pc.kode),
        None,
        "",
        "",
        json!({"kode": pc.kode}),
    );
    Ok(())
}
