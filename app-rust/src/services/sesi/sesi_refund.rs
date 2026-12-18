//! Detail sesi, riwayat pembelian paket, dan refund paket guest.

use serde_json::{json, Value};

use crate::repositories::{sesi as repo, transaksi as transaksi_repo};
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{format_display, now_db, parse_dt};

use super::sesi_service::insert_transaksi;

pub async fn detail(st: &AppState, sesi_id: i64) -> Result<Value, String> {
    let sesi = repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Sesi dengan ID {sesi_id} tidak ditemukan"))?;
    let sisa = sesi.sisa_menit(now_db());
    Ok(json!({
        "id": sesi.id,
        "tipe": sesi.tipe,
        "grup": sesi.pc_grup_nama.clone().unwrap_or_else(|| "reguler".into()),
        "pc_kode": sesi.pc_kode,
        "member_id": sesi.member_id,
        "member_nama": sesi.member_nama,
        "username": sesi.member_username,
        "guest_nama": sesi.nama_guest,
        "sisa_waktu": sisa,
        "sisa_menit": sisa,
    }))
}

/// Riwayat pembelian paket guest dalam satu rantai sesi (untuk audit refund).
pub async fn riwayat_paket(st: &AppState, sesi_id: i64) -> Result<Value, String> {
    let sesi = repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?;
    let Some(sesi) = sesi else {
        return Ok(json!({"paket": []}));
    };
    if sesi.tipe != "guest" {
        return Ok(json!({"paket": []}));
    }
    let root = sesi.sesi_asal_id.unwrap_or(sesi.id);
    let ids = repo::chain_ids(&st.pool, root)
        .await
        .map_err(|e| e.to_string())?;
    let daftar = transaksi_repo::riwayat_paket_sesi(&st.pool, &ids)
        .await
        .map_err(|e| e.to_string())?;
    let mut sisa_sekala = sesi.sisa_menit(now_db());
    let mut hasil = Vec::new();
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    for t in daftar {
        if sisa_sekala <= 0 {
            break;
        }
        let base = t.paket_durasi_menit.unwrap_or(0);
        let durasi = if t.menit > 0 { t.menit } else { base };
        let qty = if base > 0 { (durasi / base).max(1) } else { 1 };
        hasil.push(json!({
            "id": t.id,
            "nama": t.paket_nama.clone().unwrap_or_else(|| "Paket Dihapus".into()),
            "durasi_menit": durasi,
            "base_durasi_menit": base,
            "qty": qty,
            "harga": t.jumlah,
            "dibuat_pada": t.dibuat_pada.as_deref().and_then(parse_dt)
                .map(|d| format_display(d, &tz)),
            "jenis": t.jenis,
        }));
        sisa_sekala -= durasi;
    }
    Ok(json!({"paket": hasil}))
}

pub async fn refund_paket_guest(
    st: &AppState,
    sesi_id: i64,
    transaksi_id: i64,
    operator: &str,
) -> Result<Value, String> {
    let _guard = st.write().await;
    let sesi = repo::get_aktif_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .filter(|s| s.tipe == "guest")
        .ok_or("Sesi tidak aktif atau bukan tipe guest")?;
    let transaksi = transaksi_repo::get_by_id(&st.pool, transaksi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Transaksi tidak valid atau sudah direfund")?;
    let root = sesi.sesi_asal_id.unwrap_or(sesi.id);
    let chain = repo::chain_ids(&st.pool, root)
        .await
        .map_err(|e| e.to_string())?;
    if !chain.contains(&transaksi.sesi_id.unwrap_or(0))
        || transaksi.is_refunded
        || !matches!(transaksi.jenis.as_str(), "beli_paket_guest" | "tambah_waktu_guest")
    {
        return Err("Transaksi tidak valid atau sudah direfund".into());
    }
    let durasi = if transaksi.menit > 0 {
        transaksi.menit
    } else {
        transaksi.paket_durasi_menit.unwrap_or(0)
    };
    if durasi <= 0 {
        return Err("Durasi paket tidak valid untuk refund".into());
    }
    let sisa = sesi.sisa_menit(now_db());
    if sisa <= 0 {
        return Err("Sisa waktu guest sudah habis. Paket tidak dapat direfund.".into());
    }
    let sebelum = sesi.durasi_beli_menit;
    let dikurangi = durasi.min(sisa);
    let refund_jumlah = -transaksi.jumlah;
    let no_nota = nota::generate_nota(&st.pool, &crate::services::settings::settings_service::active_timezone(st).await).await;
    let user_id = nota::user_id(&st.pool, operator).await;
    let nama_paket = transaksi
        .paket_nama
        .clone()
        .unwrap_or_else(|| "?".to_string());

    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;

    if !transaksi_repo::claim_refund_tx(&mut tx, transaksi.id)
        .await
        .map_err(|e| e.to_string())?
    {
        return Err("Transaksi tidak valid atau sudah direfund".into());
    }

    sqlx::query(
        "UPDATE sesi SET durasi_beli_menit = durasi_beli_menit - ?, \
         total_bayar = MAX(0, total_bayar + ?) WHERE id = ?",
    )
    .bind(dikurangi)
    .bind(refund_jumlah)
    .bind(sesi.id)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    insert_transaksi(
        &mut tx,
        Some(sesi.id),
        None,
        transaksi.paket_id,
        "refund_paket",
        refund_jumlah,
        -dikurangi,
        &format!("Refund paket guest '{nama_paket}'"),
        Some(&no_nota),
        Some(
            &transaksi
                .metode_pembayaran
                .clone()
                .unwrap_or_else(|| "Tunai".into()),
        ),
        operator,
        user_id,
    )
    .await?;
    tx.commit().await.map_err(|e| e.to_string())?;

    let sesudah = sebelum - dikurangi;
    logger::audit_json(
        operator,
        "REFUND_PAKET",
        &format!(
            "Guest:{} | Durasi: {sebelum}m -> {sesudah}m",
            sesi.nama_guest.clone().unwrap_or_default()
        ),
        None,
        "",
        "",
        json!({
            "no_nota_refund": no_nota,
            "no_nota_original": transaksi.no_nota,
            "jumlah_refund": refund_jumlah,
            "durasi_beli_sebelum": sebelum,
            "durasi_beli_sesudah": sesudah,
            "durasi_dikurangi": dikurangi,
        }),
    );
    Ok(json!({
        "nama_guest": sesi.nama_guest,
        "durasi_beli_sebelum": sebelum,
        "durasi_beli_sesudah": sesudah,
        "durasi_dikurangi": dikurangi,
    }))
}

