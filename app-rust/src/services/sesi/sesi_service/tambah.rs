//! Penambahan waktu satu sesi (inti transaksi).

use chrono::Duration;
use serde_json::{json, Value};
use sqlx::{Sqlite, Transaction};

use crate::models::sesi::Sesi;
use crate::repositories::paket as paket_repo;
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db, parse_dt};

use super::helper::insert_transaksi;

#[allow(clippy::too_many_arguments)]
pub(super) async fn tambah_satu(
    st: &AppState,
    tx: &mut Transaction<'_, Sqlite>,
    sesi: &Sesi,
    paket_id: i64,
    qty: i64,
    metode: &str,
    operator: &str,
    audit: Option<&mut Vec<(String, Value)>>,
) -> Result<Value, String> {
    let paket = paket_repo::get_by_id(&st.pool, paket_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Paket tidak ditemukan")?;
    if !paket.active() {
        return Err("Paket tidak aktif".into());
    }
    if paket.grup_id != sesi.pc_grup_id {
        return Err(format!(
            "Paket zona {} tidak cocok dengan PC!",
            paket
                .grup_nama
                .clone()
                .unwrap_or_else(|| "reguler".into())
                .to_uppercase()
        ));
    }
    let total_menit = paket.durasi_menit * qty;
    let total_harga = paket.harga * qty;
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let no_nota = nota::generate_nota(&st.pool, &tz).await;
    let user_id = nota::user_id(&st.pool, operator).await;
    let detail = json!({
        "tipe_tambahan": "waktu",
        "nominal_transaksi": total_harga,
        "metode_pembayaran": metode,
        "waktu_ditambahkan": total_menit,
    });

    if sesi.tipe == "member" {
        let member_id = sesi.member_id.ok_or("Member tidak ditemukan")?;
        // Ambil member dari transaksi langsung agar tidak memakai saldo stale pada batch loop
        let member = sqlx::query_as::<_, crate::models::member::Member>(
            "SELECT id, username, password_hash, nama_lengkap, email, no_hp, grup_id, aktif, \
             dibuat_pada, waktu_tersimpan, kadaluarsa_pada FROM member WHERE id = ? LIMIT 1",
        )
        .bind(member_id)
        .fetch_optional(&mut **tx)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Member tidak ditemukan")?;
        let tambah_hari = paket.kadaluarsa_hari.unwrap_or(30) * qty;
        let baru = member.waktu_tersimpan + total_menit;
        let kadaluarsa = match member.kadaluarsa_pada.as_deref().and_then(parse_dt) {
            Some(exp) if member.waktu_tersimpan > 0 => {
                exp.max(now_db()) + Duration::days(tambah_hari)
            }
            _ => now_db() + Duration::days(tambah_hari),
        };
        sqlx::query("UPDATE member SET waktu_tersimpan = ?, kadaluarsa_pada = ? WHERE id = ?")
            .bind(baru)
            .bind(db_str(kadaluarsa))
            .bind(member.id)
            .execute(&mut **tx)
            .await
            .map_err(|e| e.to_string())?;
        sqlx::query("UPDATE sesi SET waktu_tersimpan_awal = waktu_tersimpan_awal + ? WHERE id = ?")
            .bind(total_menit)
            .bind(sesi.id)
            .execute(&mut **tx)
            .await
            .map_err(|e| e.to_string())?;
        insert_transaksi(
            tx,
            Some(sesi.id),
            Some(member.id),
            Some(paket.id),
            "tambah_waktu_sesi",
            total_harga,
            total_menit,
            &format!("Tambah waktu member {} x{qty}", member.username),
            Some(&no_nota),
            Some(metode),
            operator,
            user_id,
        )
        .await?;
        let pesan = format!("Member:{} | +{total_menit}m", member.username);
        match audit {
            Some(rows) => rows.push((pesan, detail)),
            None => logger::audit_json(operator, "TAMBAH_WAKTU", &pesan, None, "", "", detail),
        }
        return Ok(json!({"tipe": "member", "waktu_tersimpan": baru}));
    }

    sqlx::query(
        "UPDATE sesi SET durasi_beli_menit = durasi_beli_menit + ?, \
         total_bayar = total_bayar + ? WHERE id = ?",
    )
    .bind(total_menit)
    .bind(total_harga)
    .bind(sesi.id)
    .execute(&mut **tx)
    .await
    .map_err(|e| e.to_string())?;
    let nama_guest = sesi.nama_guest.clone().unwrap_or_else(|| "Guest".into());
    insert_transaksi(
        tx,
        Some(sesi.id),
        None,
        Some(paket.id),
        "tambah_waktu_guest",
        total_harga,
        total_menit,
        &format!("Tambah waktu guest {nama_guest} x{qty}"),
        Some(&no_nota),
        Some(metode),
        operator,
        user_id,
    )
    .await?;
    let pesan = format!("Guest:{nama_guest} | +{total_menit}m");
    match audit {
        Some(rows) => rows.push((pesan, detail)),
        None => logger::audit_json(operator, "TAMBAH_WAKTU", &pesan, None, "", "", detail),
    }
    let durasi_baru = sesi.durasi_beli_menit + total_menit;
    let terpakai = sesi.menit_terpakai(now_db());
    let sisa = (durasi_baru - terpakai).max(0);
    Ok(json!({"tipe": "guest", "sisa_menit": sisa}))
}
