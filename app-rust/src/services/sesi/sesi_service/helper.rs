//! Helper internal sesi: nama/token, konstruksi sesi, transaksi, saldo.

use sqlx::{Sqlite, Transaction};

use crate::models::sesi::Sesi;
use crate::utils::time::{db_str, now_db};

/// Nama tampilan pemakai guest (fallback "Guest").
pub fn nama_guest(sesi: &Sesi) -> String {
    sesi.nama_guest.clone().unwrap_or_else(|| "Guest".into())
}

/// Token sesi acak 64 karakter hex untuk client agent.
pub fn token_sesi() -> String {
    use rand::Rng;
    let bytes: Vec<u8> = (0..32).map(|_| rand::rng().random::<u8>()).collect();
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

pub(in crate::services::sesi) struct SesiBaru<'a> {
    pub(super) tipe: &'a str,
    pub(super) member_id: Option<i64>,
    pub(super) user_id: Option<i64>,
    pub(super) pc_id: i64,
    pub(super) paket_id: Option<i64>,
    pub(super) nama_guest: Option<&'a str>,
    pub(super) durasi: i64,
    pub(super) total: i64,
    pub(super) waktu_mulai: Option<&'a str>,
    pub(super) waktu_awal: i64,
    pub(super) asal: Option<i64>,
}

pub(in crate::services::sesi) async fn insert_sesi(
    tx: &mut Transaction<'_, Sqlite>,
    b: SesiBaru<'_>,
) -> Result<i64, String> {
    let now = db_str(now_db());
    sqlx::query(
        "INSERT INTO sesi (tipe, member_id, user_id, pc_id, paket_id, nama_guest, token_sesi, \
         mulai_pada, durasi_beli_menit, total_bayar, status, is_admin, waktu_mulai_sesi, \
         waktu_tersimpan_awal, sesi_asal_id, sisa_menit_saat_mati, \
         is_blackout_suspect, is_blackout_resolved, is_afk) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'aktif', 0, ?, ?, ?, 0, 0, 0, 0)",
    )
    .bind(b.tipe)
    .bind(b.member_id)
    .bind(b.user_id)
    .bind(b.pc_id)
    .bind(b.paket_id)
    .bind(b.nama_guest)
    .bind(token_sesi())
    .bind(&now)
    .bind(b.durasi)
    .bind(b.total)
    .bind(b.waktu_mulai)
    .bind(b.waktu_awal)
    .bind(b.asal)
    .execute(&mut **tx)
    .await
    .map(|r| r.last_insert_rowid())
    .map_err(|e| {
        if e.to_string().contains("UNIQUE") {
            "PC sedang dipakai".to_string()
        } else {
            e.to_string()
        }
    })
}

#[allow(clippy::too_many_arguments)]
pub(in crate::services::sesi) async fn insert_transaksi(
    tx: &mut Transaction<'_, Sqlite>,
    sesi_id: Option<i64>,
    member_id: Option<i64>,
    paket_id: Option<i64>,
    jenis: &str,
    jumlah: i64,
    menit: i64,
    keterangan: &str,
    no_nota: Option<&str>,
    metode: Option<&str>,
    operator: &str,
    user_id: Option<i64>,
) -> Result<(), String> {
    sqlx::query(
        "INSERT INTO transaksi (sesi_id, member_id, paket_id, user_id, jenis, jumlah, menit, \
         keterangan, dibuat_pada, no_nota, is_refunded, metode_pembayaran, operator) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)",
    )
    .bind(sesi_id)
    .bind(member_id)
    .bind(paket_id)
    .bind(user_id)
    .bind(jenis)
    .bind(jumlah)
    .bind(menit)
    .bind(keterangan)
    .bind(db_str(now_db()))
    .bind(no_nota)
    .bind(metode)
    .bind(operator)
    .execute(&mut **tx)
    .await
    .map(|_| ())
    .map_err(|e| e.to_string())
}

pub(in crate::services::sesi) async fn update_saldo_pemakai(
    tx: &mut Transaction<'_, Sqlite>,
    sesi: &Sesi,
    sisa: i64,
) -> Result<(), String> {
    if sesi.tipe == "member" {
        if let Some(member_id) = sesi.member_id {
            sqlx::query("UPDATE member SET waktu_tersimpan = ? WHERE id = ?")
                .bind(sisa)
                .bind(member_id)
                .execute(&mut **tx)
                .await
                .map_err(|e| e.to_string())?;
        }
    } else if sesi.tipe == "kasir" {
        if let Some(user_id) = sesi.user_id {
            sqlx::query("UPDATE user SET sisa_kuota_menit = ? WHERE id = ?")
                .bind(sisa)
                .bind(user_id)
                .execute(&mut **tx)
                .await
                .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}
