use serde_json::{json, Value};

use super::ringkasan::hitung;
use crate::repositories::shift as repo;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, format_display, now_db, parse_dt};

pub async fn force_close(
    st: &AppState,
    shift_id: i64,
    admin_username: &str,
    alasan: &str,
) -> Result<Value, String> {
    let alasan = alasan.trim();
    if alasan.chars().count() > 255 {
        return Err("Alasan force-close shift maksimal 255 karakter".into());
    }
    let _guard = st.write().await;
    let shift = repo::get_by_id(&st.pool, shift_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Shift tidak ditemukan")?;
    if shift.status != "AKTIF" {
        return Err("Shift sudah ditutup sebelumnya".into());
    }
    let now = db_str(now_db());
    let ringkasan = hitung(st, &shift, &now).await?;
    let total_seharusnya = ringkasan["total_seharusnya"]
        .as_i64()
        .ok_or("Gagal membaca ringkasan shift")?;
    let total_billing = ringkasan["total_billing"]
        .as_i64()
        .ok_or("Gagal membaca ringkasan shift")?;
    let total_kantin = ringkasan["total_kantin"]
        .as_i64()
        .ok_or("Gagal membaca ringkasan shift")?;
    let total_qris = ringkasan["breakdown"]["QRIS"].as_i64().unwrap_or(0);
    let total_refund = ringkasan["total_refund"]
        .as_i64()
        .ok_or("Gagal membaca ringkasan shift")?;
    let rincian = ringkasan["rincian_pembayaran"].clone();

    let mut catatan = if alasan.is_empty() {
        format!("[FORCE CLOSE oleh {admin_username}]")
    } else {
        format!("[FORCE CLOSE oleh {admin_username}] {alasan}")
    };
    if let Some(lama) = shift.catatan.clone().filter(|c| !c.is_empty()) {
        catatan = format!("{lama} | {catatan}");
    }

    repo::tutup(
        &st.pool,
        shift.id,
        &now,
        total_billing,
        total_kantin,
        total_qris,
        total_refund,
        None,
        None,
        &catatan,
        &rincian.to_string(),
    )
    .await
    .map_err(|e| e.to_string())?;

    let alasan_log = if alasan.is_empty() {
        "Penutupan paksa oleh Admin"
    } else {
        alasan
    };
    logger::rec(
        admin_username,
        "SHIFT_FORCE_CLOSE",
        &format!(
            "Admin:{admin_username} FORCE CLOSE Shift #{} Kasir:{} | Alasan:{alasan_log}",
            shift.id,
            shift.kasir_label()
        ),
    );

    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    Ok(json!({
        "id": shift.id,
        "kasir_nama": shift.kasir_label(),
        "waktu_mulai": shift.waktu_mulai.as_deref().and_then(parse_dt)
            .map(|d| format_display(d, &tz)),
        "waktu_selesai": parse_dt(&now).map(|d| format_display(d, &tz)),
        "modal_awal": shift.modal_awal,
        "total_billing": total_billing,
        "total_kantin": total_kantin,
        "total_seharusnya": total_seharusnya,
        "uang_fisik": Value::Null,
        "selisih": Value::Null,
        "catatan": catatan,
        "status": "SELESAI",
        "rincian_pembayaran": rincian,
        "detail_metode": rincian,
    }))
}
