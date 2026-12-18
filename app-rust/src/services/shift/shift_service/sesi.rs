use serde_json::{json, Value};

use super::ringkasan::hitung;
use crate::middleware::auth::Kasir;
use crate::repositories::{shift as repo, user as user_repo};
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, format_display, now_db, parse_dt};
use crate::utils::validators::{int_range, text};

pub async fn start(
    st: &AppState,
    kasir_username: &str,
    modal: i64,
    operator: &str,
) -> Result<Value, String> {
    let modal = int_range(&json!(modal), 0, 100_000_000, "Modal Awal")?;
    let kasir = user_repo::find_by_username(&st.pool, kasir_username)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Kasir tidak ditemukan")?;
    if !kasir.active() {
        return Err("Kasir tidak aktif".into());
    }
    let _guard = st.write().await;
    if let Some(aktif) = repo::get_active_any(&st.pool)
        .await
        .map_err(|e| e.to_string())?
    {
        let tz = crate::services::settings::settings_service::active_timezone(st).await;
        let sejak = aktif
            .waktu_mulai
            .as_deref()
            .and_then(parse_dt)
            .map(|d| format_display(d, &tz))
            .unwrap_or_default();
        return Err(format!(
            "Tidak dapat membuka shift baru: Masih ada shift aktif oleh '{}' sejak {sejak} (ID #{}). Selesaikan shift tersebut terlebih dahulu.",
            aktif.kasir_label(),
            aktif.id
        ));
    }
    let now = db_str(now_db());
    let id = match repo::insert(&st.pool, kasir.id, modal, &now).await {
        Ok(id) => id,
        Err(e) if e.to_string().contains("UNIQUE") => {
            return Err("Tidak dapat membuka shift baru: masih ada shift aktif".into())
        }
        Err(e) => return Err(e.to_string()),
    };
    logger::rec(
        operator,
        "SHIFT_BUKA",
        &format!("Kasir:{kasir_username} | Modal:Rp{modal}"),
    );
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .map(|s| s.to_json(&tz))
        .ok_or_else(|| "Shift tidak ditemukan".to_string())
}

pub async fn active(st: &AppState, kasir: &Kasir) -> Result<Value, String> {
    let shift = if kasir.user.role() == "admin" {
        repo::get_active_any(&st.pool).await
    } else {
        repo::get_active_by_kasir(&st.pool, kasir.user.id).await
    }
    .map_err(|e| e.to_string())?;
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    Ok(json!({
        "success": true,
        "shift": shift.map(|s| s.to_json(&tz)),
    }))
}

pub async fn end(
    st: &AppState,
    kasir_id: i64,
    uang_fisik: i64,
    catatan: Option<&str>,
    operator: &str,
) -> Result<Value, String> {
    let uang_fisik = int_range(&json!(uang_fisik), 0, 100_000_000, "Uang Fisik")?;
    let catatan = text(catatan.unwrap_or(""), 0, 255, "Catatan Shift", false)?;
    let _guard = st.write().await;
    let shift = repo::get_active_by_kasir(&st.pool, kasir_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Tidak ada shift aktif")?;
    let now = db_str(now_db());
    let ringkasan = hitung(st, &shift, &now).await?;
    let total_seharusnya = ringkasan["total_seharusnya"]
        .as_i64()
        .ok_or("Gagal membaca ringkasan shift")?;
    let selisih = uang_fisik - total_seharusnya;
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

    repo::tutup(
        &st.pool,
        shift.id,
        &now,
        total_billing,
        total_kantin,
        total_qris,
        total_refund,
        Some(uang_fisik),
        Some(selisih),
        &catatan,
        &rincian.to_string(),
    )
    .await
    .map_err(|e| e.to_string())?;

    let catatan_log = if catatan.is_empty() {
        "-"
    } else {
        catatan.as_str()
    };
    let tandai = if selisih > 0 {
        format!("+Rp {}", super::struk::ribuan(selisih))
    } else {
        format!("-Rp {}", super::struk::ribuan(selisih.abs()))
    };
    logger::rec(
        operator,
        "SHIFT_TUTUP",
        &format!(
            "Kasir:{} | Modal:Rp{} | Billing:Rp{} | Kantin:Rp{} | QRIS:Rp{} | Fisik:Rp{} | Selisih:{tandai} | Catatan:{}",
            shift.kasir_label(),
            super::struk::ribuan(shift.modal_awal),
            super::struk::ribuan(total_billing),
            super::struk::ribuan(total_kantin),
            super::struk::ribuan(total_qris),
            super::struk::ribuan(uang_fisik),
            catatan_log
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
        "total_qris": total_qris,
        "total_refund": total_refund,
        "total_pendapatan": total_billing + total_kantin,
        "total_seharusnya": total_seharusnya,
        "uang_fisik": uang_fisik,
        "selisih": selisih,
        "catatan": catatan,
        "status": "SELESAI",
        "rincian_pembayaran": rincian,
        "detail_metode": rincian,
    }))
}
