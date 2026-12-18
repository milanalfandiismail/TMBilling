//! Arsip, restore, dan hapus permanen menu.

use crate::models::menu::MenuItem;
use crate::repositories::menu as repo;
use crate::state::AppState;
use crate::utils::logger;
use serde_json::json;

use super::gambar::hapus_gambar;
use super::helper::menu_aktif;

pub async fn archive(st: &AppState, id: i64, operator: &str) -> Result<String, String> {
    let menu = repo::get_by_id_any(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())?;
    if !menu.is_active {
        return Err("Menu sudah diarsipkan sebelumnya".into());
    }
    let transaksi_count = repo::count_transaksi(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    let _guard = st.write().await;
    repo::set_active(&st.pool, id, false)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "ARSIP_MENU",
        &format!("Menu '{}' diarsipkan ke daftar arsip menu", menu.nama),
        None,
        "",
        "",
        json!({"nama": menu.nama, "transaksi_historis": transaksi_count}),
    );
    Ok(menu.nama)
}

pub async fn restore(st: &AppState, id: i64, operator: &str) -> Result<MenuItem, String> {
    let menu = repo::get_by_id_any(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())?;
    if menu.is_active {
        return Ok(menu);
    }
    if let Some(dup) = repo::find_by_nama(&st.pool, &menu.nama)
        .await
        .map_err(|e| e.to_string())?
    {
        if dup.id != menu.id {
            return Err(format!(
                "Menu aktif dengan nama '{}' sudah ada di katalog",
                menu.nama
            ));
        }
    }
    let _guard = st.write().await;
    repo::set_active(&st.pool, id, true)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "RESTORE_MENU",
        &format!(
            "Menu '{}' berhasil dipulihkan dari arsip ke katalog aktif",
            menu.nama
        ),
        None,
        "",
        "",
        json!({"nama": menu.nama, "harga": menu.harga, "stok": menu.stok}),
    );
    menu_aktif(st, id).await
}

/// Hapus permanen menu **beserta** seluruh transaksi F&B terkait.
pub async fn hard_delete(st: &AppState, id: i64, operator: &str) -> Result<(String, i64), String> {
    let menu = repo::get_by_id_any(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())?;
    let transaksi_count = repo::count_transaksi(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    let _guard = st.write().await;
    if transaksi_count > 0 {
        repo::set_active(&st.pool, id, false)
            .await
            .map_err(|e| e.to_string())?;
        logger::audit_json(
            operator,
            "ARSIP_MENU",
            &format!(
                "Menu '{}' diarsipkan; {transaksi_count} transaksi historis dipertahankan",
                menu.nama
            ),
            None,
            "",
            "",
            json!({"nama": menu.nama, "transaksi_dipertahankan": transaksi_count}),
        );
        return Ok((menu.nama, 0));
    }
    repo::delete(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    if let Some(path) = menu.gambar_path.as_deref() {
        hapus_gambar(st, path).await;
    }
    logger::audit_json(
        operator,
        "HAPUS_MENU_PERMANEN",
        &format!("Menu '{}' dihapus permanen", menu.nama),
        None,
        "",
        "",
        json!({"nama": menu.nama, "transaksi_dihapus": 0}),
    );
    Ok((menu.nama, 0))
}
