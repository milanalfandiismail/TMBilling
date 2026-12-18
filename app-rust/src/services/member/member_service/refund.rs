use chrono::Duration;
use serde_json::{json, Value};

use super::helpers::terapkan_kadaluarsa;
use crate::repositories::{
    member as repo, paket as paket_repo, sesi as sesi_repo, transaksi as trx_repo,
};
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db, parse_dt};

pub async fn refund(
    st: &AppState,
    member_id: i64,
    transaksi_id: i64,
    operator: &str,
) -> Result<Value, String> {
    let _guard = st.write().await;
    let Some(mut member) = repo::get_by_id(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Err("Member tidak ditemukan".into());
    };
    let trx = trx_repo::get_by_id(&st.pool, transaksi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Transaksi tidak valid atau sudah direfund")?;
    if trx.member_id != Some(member_id)
        || trx.is_refunded
        || !matches!(
            trx.jenis.as_str(),
            "beli_paket_member" | "tambah_waktu_sesi"
        )
    {
        return Err("Transaksi tidak valid atau sudah direfund".into());
    }
    let now = now_db();
    terapkan_kadaluarsa(&mut member, now);

    let paket = match trx.paket_id {
        Some(pid) => paket_repo::get_by_id(&st.pool, pid)
            .await
            .map_err(|e| e.to_string())?,
        None => None,
    };
    let durasi = if trx.menit > 0 {
        trx.menit
    } else {
        paket.as_ref().map(|p| p.durasi_menit).unwrap_or(0)
    };
    if durasi <= 0 {
        return Err("Durasi paket tidak valid untuk refund".into());
    }
    if member.waktu_tersimpan <= 0 {
        return Err("Saldo waktu member sudah habis. Paket tidak dapat direfund.".into());
    }

    let saldo_sebelum = member.waktu_tersimpan;
    let waktu_baru = (saldo_sebelum - durasi).max(0);
    let dipotong = saldo_sebelum - waktu_baru;

    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;

    let claimed = sqlx::query(
        "UPDATE transaksi SET is_refunded = 1 WHERE id = ? AND COALESCE(is_refunded, 0) = 0",
    )
    .bind(transaksi_id)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?
    .rows_affected()
        > 0;

    if !claimed {
        return Err("Transaksi tidak valid atau sudah direfund".into());
    }

    if let Some(mut sesi) = sesi_repo::get_aktif_by_member(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?
    {
        sesi.waktu_tersimpan_awal -= dipotong;
        sqlx::query("UPDATE sesi SET waktu_tersimpan_awal = ? WHERE id = ?")
            .bind(sesi.waktu_tersimpan_awal.max(0))
            .bind(sesi.id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;
    }

    let base = paket
        .as_ref()
        .map(|p| p.durasi_menit)
        .unwrap_or(durasi)
        .max(1);
    let qty = (durasi / base).max(1);
    let hari = paket.as_ref().and_then(|p| p.kadaluarsa_hari).unwrap_or(30) * qty;
    if let Some(exp) = member.kadaluarsa_pada.as_deref().and_then(parse_dt) {
        let baru = (exp - Duration::days(hari)).max(now);
        member.kadaluarsa_pada = Some(db_str(baru));
    }
    member.waktu_tersimpan = waktu_baru;
    sqlx::query("UPDATE member SET waktu_tersimpan = ?, kadaluarsa_pada = ? WHERE id = ?")
        .bind(waktu_baru)
        .bind(member.kadaluarsa_pada.as_deref())
        .bind(member_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;

    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let no_nota = nota::generate_nota(&st.pool, &tz).await;
    let nama_paket = paket
        .as_ref()
        .map(|p| p.nama.clone())
        .unwrap_or_else(|| "Paket Dihapus".into());
    sqlx::query(
        "INSERT INTO transaksi (member_id, paket_id, jenis, jumlah, menit, keterangan, \
         dibuat_pada, no_nota, is_refunded, metode_pembayaran, operator) \
         VALUES (?, ?, 'refund_paket', ?, ?, ?, ?, ?, 0, ?, ?)",
    )
    .bind(member_id)
    .bind(trx.paket_id)
    .bind(-trx.jumlah)
    .bind(-durasi)
    .bind(format!("Refund paket '{nama_paket}'"))
    .bind(db_str(now))
    .bind(&no_nota)
    .bind(trx.metode_pembayaran.as_deref())
    .bind(operator)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;

    tx.commit().await.map_err(|e| e.to_string())?;

    logger::rec(
        operator,
        "REFUND_PAKET",
        &format!(
            "Member:{} | Saldo: {saldo_sebelum}m -> {waktu_baru}m",
            member.username
        ),
    );
    logger::rec(
        operator,
        "TRANSAKSI",
        &format!("REFUND | Nota:{no_nota} | Rp {}", -trx.jumlah),
    );
    Ok(json!({
        "username": member.username,
        "saldo_sebelum": saldo_sebelum,
        "saldo_sesudah": waktu_baru,
        "durasi_dikurangi": durasi,
    }))
}
