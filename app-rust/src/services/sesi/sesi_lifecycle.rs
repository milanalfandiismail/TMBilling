//! Mesin sesi bermain: buka, tambah waktu, pindah PC, tutup, refund, cleanup.

use chrono::{Duration, NaiveDateTime};
use serde_json::json;

use crate::models::sesi::Sesi;
use crate::repositories::{
    member as member_repo, pc as pc_repo, sesi as repo,
};
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db, parse_dt};

/// Nama tampilan pemakai guest (fallback "Guest").
use super::{insert_sesi, insert_transaksi, update_saldo_pemakai, SesiBaru};

pub async fn tutup(st: &AppState, sesi_id: i64, operator: &str) -> Result<(), String> {
    let _guard = st.write().await;
    tutup_locked(st, sesi_id, operator).await
}

/// Versi tanpa memegang `WRITE_LOCK` (dipakai cleanup & alur client yang sudah mengunci).
pub async fn tutup_locked(st: &AppState, sesi_id: i64, operator: &str) -> Result<(), String> {
    let sesi = repo::get_aktif_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Sesi tidak ditemukan")?;
    let sisa = sesi.sisa_menit(now_db());
    let now = db_str(now_db());
    let user_id = nota::user_id(&st.pool, operator).await;

    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    update_saldo_pemakai(&mut tx, &sesi, sisa).await?;
    sqlx::query(
        "UPDATE sesi SET status = 'selesai', selesai_pada = ?, is_afk = 0, afk_pin = NULL, \
         afk_sejak = NULL WHERE id = ?",
    )
    .bind(&now)
    .bind(sesi.id)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    if sesi.tipe == "admin" {
        if let Some(pc_id) = sesi.pc_id {
            sqlx::query("UPDATE pc SET is_admin_mode = 0 WHERE id = ?")
                .bind(pc_id)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;
        }
    }
    insert_transaksi(
        &mut tx,
        Some(sesi.id),
        sesi.member_id,
        None,
        "tutup_sesi",
        0,
        0,
        &format!("Sesi {} ditutup oleh {operator}", sesi.tipe),
        None,
        None,
        operator,
        user_id,
    )
    .await?;
    tx.commit().await.map_err(|e| e.to_string())?;

    let terpakai = sesi.menit_terpakai(now_db());
    logger::audit_json(
        operator,
        "TUTUP_SESI",
        &format!(
            "{} | PC:{} | Main:{terpakai}m",
            sesi.tipe.to_uppercase(),
            sesi.pc_kode.clone().unwrap_or_default()
        ),
        None,
        "",
        "",
        json!({
            "tipe": sesi.tipe,
            "menit_terpakai": terpakai,
            "pc_kode": sesi.pc_kode,
        }),
    );
    Ok(())
}

pub async fn pindah_pc(
    st: &AppState,
    sesi_id: i64,
    pc_kode_baru: Option<&str>,
    operator: &str,
) -> Result<(String, String), String> {
    let _guard = st.write().await;
    let sesi = repo::get_aktif_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Data tidak valid")?;
    let pc_baru = pc_repo::find_by_kode(&st.pool, pc_kode_baru.unwrap_or(""))
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Data tidak valid")?;
    if Some(pc_baru.id) == sesi.pc_id {
        return Err("Tidak dapat memindahkan sesi ke unit PC yang sama".into());
    }
    if sesi.pc_grup_id != pc_baru.grup_id {
        return Err("Beda grup zona!".into());
    }
    if repo::get_aktif_by_pc(&st.pool, pc_baru.id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("PC tujuan sedang dipakai".into());
    }

    let pc_lama = sesi.pc_kode.clone().unwrap_or_default();
    let sisa = sesi.sisa_menit(now_db());
    let now = db_str(now_db());
    let user_id = nota::user_id(&st.pool, operator).await;

    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    update_saldo_pemakai(&mut tx, &sesi, sisa).await?;
    let target: Vec<i64> = if let Some(member_id) = sesi.member_id {
        sqlx::query_scalar("SELECT id FROM sesi WHERE member_id = ? AND status = 'aktif'")
            .bind(member_id)
            .fetch_all(&mut *tx)
            .await
            .map_err(|e| e.to_string())?
    } else if let Some(user_id) = sesi.user_id {
        sqlx::query_scalar("SELECT id FROM sesi WHERE user_id = ? AND status = 'aktif'")
            .bind(user_id)
            .fetch_all(&mut *tx)
            .await
            .map_err(|e| e.to_string())?
    } else {
        vec![sesi.id]
    };
    for id in target {
        sqlx::query(
            "UPDATE sesi SET status = 'selesai', selesai_pada = ?, is_afk = 0, afk_pin = NULL, \
             afk_sejak = NULL WHERE id = ?",
        )
        .bind(&now)
        .bind(id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    }
    let asal = sesi.sesi_asal_id.unwrap_or(sesi.id);
    let sesi_baru = insert_sesi(
        &mut tx,
        SesiBaru {
            tipe: &sesi.tipe,
            member_id: sesi.member_id,
            user_id: sesi.user_id,
            pc_id: pc_baru.id,
            paket_id: sesi.paket_id,
            nama_guest: sesi.nama_guest.as_deref(),
            durasi: sisa,
            total: 0,
            waktu_mulai: Some(&now),
            waktu_awal: sisa,
            asal: Some(asal),
        },
    )
    .await?;
    insert_transaksi(
        &mut tx,
        Some(sesi_baru),
        sesi.member_id,
        None,
        "pindah_pc",
        0,
        0,
        &format!("Pindah dari {pc_lama} ke {}", pc_baru.kode),
        None,
        None,
        operator,
        user_id,
    )
    .await?;
    tx.commit()
        .await
        .map_err(|_| "Gagal memindahkan sesi".to_string())?;

    logger::audit_json(
        operator,
        "PINDAH_PC",
        &format!("{pc_lama} -> {} | Sisa:{sisa}m", pc_baru.kode),
        None,
        "",
        "",
        json!({"pc_lama": pc_lama, "pc_baru": pc_baru.kode, "sisa_waktu": sisa}),
    );
    Ok((pc_lama, pc_baru.kode))
}

/// Tutup sesi yang waktunya habis (heartbeat masih segar ≤120 detik).
pub async fn cleanup_expired(st: &AppState) -> i64 {
    let _guard = st.write().await;
    let now = now_db();
    let mut count = 0;
    let daftar = repo::get_all_aktif(&st.pool).await.unwrap_or_default();
    // Grace: minimal 1 menit toleransi sebelum auto-close untuk sesi yang baru lewat batas
    let ambang_kadaluarsa = now - Duration::seconds(60);
    for sesi in daftar {
        if sesi.tipe == "admin" {
            continue;
        }
        if let Some(sync) = sesi.last_sync.as_deref().and_then(parse_dt) {
            if (now - sync).num_seconds() > 120 {
                continue;
            }
        }
        let basis = crate::services::sesi::sisa::BasisSisa {
            tipe: &sesi.tipe,
            mulai_pada: sesi.mulai_pada.as_deref(),
            selesai_pada: sesi.selesai_pada.as_deref(),
            waktu_mulai_sesi: sesi.waktu_mulai_sesi.as_deref(),
            durasi_beli_menit: sesi.durasi_beli_menit,
            menit_pause_total: sesi.menit_pause_total,
            waktu_tersimpan_awal: sesi.waktu_tersimpan_awal,
            member_waktu_tersimpan: None,
        };
        if crate::services::sesi::sisa::hitung_sisa_pada(&basis, ambang_kadaluarsa) > 0 {
            continue;
        }
        match tutup_locked(st, sesi.id, "system").await {
            Ok(_) => count += 1,
            Err(e) => tracing::warn!(error = %e, sesi_id = sesi.id, "gagal menutup sesi kadaluarsa"),
        }
    }
    count
}

/// Reset mode admin pada PC yang heartbeat-nya sudah mati.
pub async fn cleanup_inactive_admin_sessions(st: &AppState) -> u64 {
    let _guard = st.write().await;
    let daftar: Vec<i64> = sqlx::query_scalar("SELECT id FROM pc WHERE is_admin_mode = 1")
        .fetch_all(&st.pool)
        .await
        .unwrap_or_default();
    let mut count = 0;
    for pc_id in daftar {
        if st.online.is_online(pc_id) {
            continue;
        }
        if let Err(e) = sqlx::query("UPDATE pc SET is_admin_mode = 0 WHERE id = ?")
            .bind(pc_id)
            .execute(&st.pool)
            .await
        {
            tracing::warn!(error = %e, pc_id, "gagal mereset mode admin PC");
        }
        if let Err(e) = sqlx::query(
            "UPDATE sesi SET status = 'selesai', selesai_pada = ?, is_afk = 0 \
             WHERE pc_id = ? AND tipe = 'admin' AND status = 'aktif'",
        )
        .bind(db_str(now_db()))
        .bind(pc_id)
        .execute(&st.pool)
        .await
        {
            tracing::warn!(error = %e, pc_id, "gagal menutup sesi admin tidak aktif");
        }
        count += 1;
    }
    if count > 0 {
        logger::audit_json(
            "system",
            "CLEANUP",
            &format!("Reset {count} PC dari mode Admin (Idle timeout)"),
            None,
            "",
            "",
            json!({"pc": count}),
        );
    }
    count
}


pub async fn sync_waktu_member(st: &AppState, sesi: &Sesi) -> i64 {
    let sisa = sesi.sisa_menit(now_db());
    if sesi.tipe == "member" {
        if let Some(member_id) = sesi.member_id {
            if let Err(e) = member_repo::set_waktu_tersimpan(&st.pool, member_id, sisa).await {
                tracing::warn!(error = %e, member_id, "gagal menyimpan waktu member");
            }
        }
    } else if sesi.tipe == "kasir" {
        if let Some(user_id) = sesi.user_id {
            if let Err(e) = sqlx::query("UPDATE user SET sisa_kuota_menit = ? WHERE id = ?")
                .bind(sisa)
                .bind(user_id)
                .execute(&st.pool)
                .await
            {
                tracing::warn!(error = %e, user_id, "gagal menyimpan sisa kuota kasir");
            }
        }
    }
    sisa
}

/// Dipakai blackout: sisa menit pada titik waktu acuan.
pub fn sisa_pada(sesi: &Sesi, acuan: NaiveDateTime) -> i64 {
    sesi.hitung_sisa_pada(acuan)
}

