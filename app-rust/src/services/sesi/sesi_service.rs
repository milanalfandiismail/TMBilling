//! Mesin sesi bermain: buka, tambah waktu, pindah PC, tutup, refund, cleanup.

use chrono::{Duration, NaiveDateTime};
use serde_json::{json, Value};
use sqlx::{Sqlite, Transaction};

use crate::models::sesi::Sesi;
use crate::repositories::{
    member as member_repo, paket as paket_repo, pc as pc_repo, sesi as repo,
};
use crate::services::menu::menu_service;
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db, parse_dt};
use crate::utils::validators::{int_range, text};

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

pub(super) struct SesiBaru<'a> {
    tipe: &'a str,
    member_id: Option<i64>,
    user_id: Option<i64>,
    pc_id: i64,
    paket_id: Option<i64>,
    nama_guest: Option<&'a str>,
    durasi: i64,
    total: i64,
    waktu_mulai: Option<&'a str>,
    waktu_awal: i64,
    asal: Option<i64>,
}

pub(super) async fn insert_sesi(tx: &mut Transaction<'_, Sqlite>, b: SesiBaru<'_>) -> Result<i64, String> {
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
pub(super) async fn insert_transaksi(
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

pub async fn buka_member(
    st: &AppState,
    pc_kode: Option<&str>,
    username: Option<&str>,
    operator: &str,
) -> Result<Sesi, String> {
    let _guard = st.write().await;
    let pc = pc_repo::find_by_kode(&st.pool, pc_kode.unwrap_or(""))
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak tersedia")?;
    if repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("PC tidak tersedia".into());
    }
    let member = member_repo::get_by_username(&st.pool, username.unwrap_or(""))
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Member tidak ditemukan")?;
    if Some(member.grup_id) != pc.grup_id {
        return Err(format!(
            "Member {} dilarang di PC {}",
            member_grup_nama(st, member.grup_id).await.to_uppercase(),
            pc.grup_nama
                .clone()
                .unwrap_or_else(|| "reguler".into())
                .to_uppercase()
        ));
    }
    if member.kadaluarsa(now_db()) {
        let _ = member_repo::set_waktu_tersimpan(&st.pool, member.id, 0).await;
        return Err("Waktu habis".into());
    }
    if member.waktu_tersimpan <= 0 {
        return Err("Waktu habis".into());
    }
    if repo::get_aktif_by_member(&st.pool, member.id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("Member sudah memiliki sesi aktif".into());
    }

    let now = db_str(now_db());
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let sesi_id = insert_sesi(
        &mut tx,
        SesiBaru {
            tipe: "member",
            member_id: Some(member.id),
            user_id: None,
            pc_id: pc.id,
            paket_id: None,
            nama_guest: None,
            durasi: 0,
            total: 0,
            waktu_mulai: Some(&now),
            waktu_awal: member.waktu_tersimpan,
            asal: None,
        },
    )
    .await?;
    tx.commit().await.map_err(|e| e.to_string())?;

    logger::audit_json(
        operator,
        "BUKA_MEMBER",
        &format!("PC:{} | Member:{}", pc.kode, member.username),
        None,
        "",
        "",
        json!({
            "member_id": member.id,
            "username_member": member.username,
            "sisa_saldo_sebelumnya": member.waktu_tersimpan,
            "paket_id": null,
        }),
    );
    repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Sesi gagal dibuat".to_string())
}

async fn member_grup_nama(st: &AppState, grup_id: i64) -> String {
    sqlx::query_scalar("SELECT nama FROM grup WHERE id = ?")
        .bind(grup_id)
        .fetch_optional(&st.pool)
        .await
        .ok()
        .flatten()
        .unwrap_or_else(|| "reguler".into())
}

/// Sesi admin untuk maintenance PC (token dibuat server, dipakai handshake client).
pub async fn buka_admin(st: &AppState, pc_id: i64, admin_nama: &str) -> Result<i64, String> {
    let _guard = st.write().await;
    let now = db_str(now_db());
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let id = insert_sesi(
        &mut tx,
        SesiBaru {
            tipe: "admin",
            member_id: None,
            user_id: None,
            pc_id,
            paket_id: None,
            nama_guest: Some(admin_nama),
            durasi: 0,
            total: 0,
            waktu_mulai: Some(&now),
            waktu_awal: 0,
            asal: None,
        },
    )
    .await?;
    sqlx::query("UPDATE sesi SET is_admin = 1 WHERE id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;
    Ok(id)
}

#[allow(clippy::too_many_arguments)]
async fn tambah_satu(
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
             dibuat_pada, waktu_tersimpan, kadaluarsa_pada FROM member WHERE id = ? LIMIT 1"
        )
        .bind(member_id)
        .fetch_optional(&mut **tx)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Member tidak ditemukan")?;
        let tambah_hari = paket.kadaluarsa_hari.unwrap_or(30) * qty;
        let baru = member.waktu_tersimpan + total_menit;
        let kadaluarsa = match member.kadaluarsa_pada.as_deref().and_then(parse_dt) {
            Some(exp) if member.waktu_tersimpan > 0 => exp.max(now_db()) + Duration::days(tambah_hari),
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

pub(super) async fn update_saldo_pemakai(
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

#[path = "sesi_lifecycle.rs"]
mod sesi_lifecycle;
pub use sesi_lifecycle::{cleanup_expired, cleanup_inactive_admin_sessions, pindah_pc, sisa_pada, sync_waktu_member, tutup, tutup_locked};

pub use super::sesi_refund::{detail, refund_paket_guest, riwayat_paket};
