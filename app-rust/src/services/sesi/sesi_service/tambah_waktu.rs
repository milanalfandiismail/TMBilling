//! Penambahan waktu publik (single dan batch).

use serde_json::{json, Value};

use crate::repositories::{paket as paket_repo, sesi as repo};
use crate::services::menu::menu_service;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::validators::int_range;

use super::tambah::tambah_satu;

pub async fn tambah_waktu(
    st: &AppState,
    sesi_id: i64,
    paket_id: Option<i64>,
    qty: i64,
    metode: Option<&str>,
    operator: &str,
    client_request_id: Option<&str>,
) -> Result<(i64, Value), String> {
    let guard = crate::utils::idempotency::IdempotencyGuard::acquire(client_request_id)?;
    let _guard = st.write().await;
    let qty = int_range(&json!(qty), 1, 100, "Kuantitas paket")?;
    let metode = menu_service::metode_pembayaran(st, metode).await?;
    let sesi = repo::get_aktif_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Sesi tidak aktif")?;
    if !matches!(sesi.tipe.as_str(), "guest" | "member") {
        return Err("Sesi admin tidak bisa ditambah waktu".into());
    }
    let paket_id = paket_id.ok_or("Paket tidak ditemukan")?;
    let paket = paket_repo::get_by_id(&st.pool, paket_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Paket tidak ditemukan")?;

    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let hasil = tambah_satu(st, &mut tx, &sesi, paket_id, qty, &metode, operator, None).await?;
    tx.commit().await.map_err(|e| e.to_string())?;
    guard.commit();
    Ok((paket.durasi_menit * qty, hasil))
}

/// Tambah waktu beberapa sesi; satu commit untuk semua (rollback total bila gagal).
pub async fn tambah_waktu_batch(
    st: &AppState,
    entries: Vec<(i64, i64, i64)>,
    metode: Option<&str>,
    operator: &str,
    client_request_id: Option<&str>,
) -> Result<(), String> {
    let guard = crate::utils::idempotency::IdempotencyGuard::acquire(client_request_id)?;
    let _guard = st.write().await;
    let metode = menu_service::metode_pembayaran(st, metode).await?;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let mut audit: Vec<(String, Value)> = Vec::new();
    for (sesi_id, paket_id, qty) in entries {
        let qty = int_range(&json!(qty), 1, 100, "Kuantitas paket")?;
        let sesi = repo::get_aktif_by_id(&st.pool, sesi_id)
            .await
            .map_err(|e| e.to_string())?
            .ok_or("Sesi tidak aktif")?;
        if !matches!(sesi.tipe.as_str(), "guest" | "member") {
            return Err("Sesi admin tidak bisa ditambah waktu".into());
        }
        tambah_satu(
            st,
            &mut tx,
            &sesi,
            paket_id,
            qty,
            &metode,
            operator,
            Some(&mut audit),
        )
        .await?;
    }
    tx.commit().await.map_err(|e| e.to_string())?;
    guard.commit();
    for (pesan, detail) in audit {
        logger::audit_json(operator, "TAMBAH_WAKTU", &pesan, None, "", "", detail);
    }
    Ok(())
}
