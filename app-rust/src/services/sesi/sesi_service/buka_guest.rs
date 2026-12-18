//! Buka sesi guest berbayar paket.

use serde_json::json;

use crate::models::sesi::Sesi;
use crate::repositories::{paket as paket_repo, pc as pc_repo, sesi as repo};
use crate::services::menu::menu_service;
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::validators::text;

use super::helper::{insert_sesi, insert_transaksi, SesiBaru};

pub async fn buka_guest(
    st: &AppState,
    pc_kode: Option<&str>,
    paket_id: Option<i64>,
    nama_guest: Option<&str>,
    operator: &str,
    metode: Option<&str>,
) -> Result<Sesi, String> {
    let _guard = st.write().await;
    let nama = text(nama_guest.unwrap_or("Guest"), 1, 50, "Nama Guest", true)?;
    let metode = menu_service::metode_pembayaran(st, metode).await?;
    let pc = pc_repo::find_by_kode(&st.pool, pc_kode.unwrap_or(""))
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak ditemukan")?;
    if repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("PC sedang dipakai".into());
    }
    let paket = paket_repo::get_by_id(&st.pool, paket_id.unwrap_or(0))
        .await
        .map_err(|e| e.to_string())?
        .filter(|p| p.active())
        .ok_or("Paket tidak valid")?;
    if paket.grup_id != pc.grup_id {
        return Err(format!(
            "PC {} dilarang pakai paket {}",
            pc.grup_nama
                .clone()
                .unwrap_or_else(|| "reguler".into())
                .to_uppercase(),
            paket
                .grup_nama
                .clone()
                .unwrap_or_else(|| "reguler".into())
                .to_uppercase()
        ));
    }
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let no_nota = nota::generate_nota(&st.pool, &tz).await;
    let user_id = nota::user_id(&st.pool, operator).await;

    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let sesi_id = insert_sesi(
        &mut tx,
        SesiBaru {
            tipe: "guest",
            member_id: None,
            user_id: None,
            pc_id: pc.id,
            paket_id: Some(paket.id),
            nama_guest: Some(&nama),
            durasi: paket.durasi_menit,
            total: paket.harga,
            waktu_mulai: None,
            waktu_awal: 0,
            asal: None,
        },
    )
    .await?;
    insert_transaksi(
        &mut tx,
        Some(sesi_id),
        None,
        Some(paket.id),
        "beli_paket_guest",
        paket.harga,
        paket.durasi_menit,
        &format!("Guest '{nama}' di {}", pc.kode),
        Some(&no_nota),
        Some(&metode),
        operator,
        user_id,
    )
    .await?;
    tx.commit().await.map_err(|e| e.to_string())?;

    logger::audit_json(
        operator,
        "BUKA_GUEST",
        &format!("PC:{} | Guest:{nama} | {}m", pc.kode, paket.durasi_menit),
        None,
        "",
        "",
        json!({
            "nominal_pembayaran": paket.harga,
            "metode_pembayaran": metode,
            "durasi_menit": paket.durasi_menit,
            "paket_id": paket.id,
        }),
    );
    logger::audit_json(
        operator,
        "TRANSAKSI",
        &format!("Nota:{no_nota} | Beli:{} | Rp {}", paket.nama, paket.harga),
        None,
        "",
        "",
        json!({
            "nominal_transaksi": paket.harga,
            "metode_pembayaran": metode,
            "tipe_tambahan": "paket",
            "paket_id": paket.id,
        }),
    );

    repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Sesi gagal dibuat".to_string())
}
