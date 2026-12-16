use serde_json::{json, Value};

use crate::models::sesi::Sesi;
use crate::repositories::{pc as pc_repo, sesi as repo};
use crate::services::sesi::sesi_service;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};

async fn buka_ulang_guest(
    st: &AppState,
    sesi: &Sesi,
    pc_id: i64,
    operator: &str,
) -> Result<Value, String> {
    let now = now_db();
    let now_str = db_str(now);
    let asal = sesi.sesi_asal_id.unwrap_or(sesi.id);
    let sisa = sesi.sisa_menit_saat_mati;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    sqlx::query(
        "UPDATE sesi SET status = 'selesai', is_blackout_resolved = 1, waktu_resolved = ?, \
         is_afk = 0, afk_pin = NULL, afk_sejak = NULL WHERE id = ?",
    )
    .bind(&now_str)
    .bind(sesi.id)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    let baru: i64 = sqlx::query_scalar(
        "INSERT INTO sesi (tipe, pc_id, paket_id, nama_guest, token_sesi, mulai_pada, \
         durasi_beli_menit, total_bayar, status, is_admin, waktu_mulai_sesi, \
         waktu_tersimpan_awal, sesi_asal_id, sisa_menit_saat_mati, \
         is_blackout_suspect, is_blackout_resolved, is_afk) \
         VALUES ('guest', ?, ?, ?, ?, ?, ?, ?, 'aktif', 0, ?, ?, ?, 0, 0, 0, 0) RETURNING id",
    )
    .bind(pc_id)
    .bind(sesi.paket_id)
    .bind(&sesi.nama_guest)
    .bind(sesi_service::token_sesi())
    .bind(&now_str)
    .bind(sisa)
    .bind(sesi.total_bayar)
    .bind(&now_str)
    .bind(sisa)
    .bind(asal)
    .fetch_one(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;
    let _ = operator;
    Ok(json!({"sesi_id": baru, "sisa_menit": sisa}))
}

pub async fn resolve_guest_sama(
    st: &AppState,
    sesi_id: i64,
    operator: &str,
) -> Result<Value, String> {
    let _guard = st.write().await;
    let sesi = repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .filter(|s| s.tipe == "guest" && s.is_blackout_suspect && !s.is_blackout_resolved)
        .ok_or("Sesi tidak valid")?;
    let Some(pc_id) = sesi.pc_id else {
        return Err("PC sudah tidak aktif".into());
    };
    let pc = pc_repo::get_by_id(&st.pool, pc_id)
        .await
        .map_err(|e| e.to_string())?
        .filter(|p| p.active())
        .ok_or("PC sudah tidak aktif")?;
    if repo::get_aktif_by_pc(&st.pool, pc.id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err(format!("PC {} sedang digunakan.", pc.kode));
    }
    let hasil = buka_ulang_guest(st, &sesi, pc.id, operator).await?;
    let sisa = hasil["sisa_menit"].as_i64().unwrap_or(0);
    let nama = sesi_service::nama_guest(&sesi);
    logger::audit_json(
        operator,
        "BLACKOUT_RESOLVE_GUEST_SAMA",
        &format!("{nama} lanjut di PC:{}", pc.kode),
        None,
        "",
        "",
        json!({"sesi_id": sesi.id, "pc": pc.kode, "sisa_menit": sisa}),
    );
    Ok(json!({"pc": pc.kode, "sisa_menit": sisa, "nama_guest": nama}))
}

pub async fn resolve_guest_lanjut(
    st: &AppState,
    sesi_id: i64,
    pc_baru_id: Option<i64>,
    operator: &str,
) -> Result<Value, String> {
    let _guard = st.write().await;
    let sesi = repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Data tidak ditemukan")?;
    let pc_baru = pc_repo::get_by_id(&st.pool, pc_baru_id.unwrap_or(0))
        .await
        .map_err(|e| e.to_string())?
        .filter(|p| p.active())
        .ok_or("PC tujuan sudah tidak aktif")?;
    if sesi.tipe != "guest" {
        return Err("Sesi guest tidak ditemukan".into());
    }
    if !sesi.is_blackout_suspect || sesi.is_blackout_resolved {
        return Err("Sesi bukan suspect blackout yang valid".into());
    }
    if sesi.pc_grup_id != pc_baru.grup_id {
        return Err("Hanya bisa pindah ke PC grup yang sama".into());
    }
    if repo::get_aktif_by_pc(&st.pool, pc_baru.id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err(format!("PC {} sedang digunakan", pc_baru.kode));
    }
    let hasil = buka_ulang_guest(st, &sesi, pc_baru.id, operator).await?;
    let sisa = hasil["sisa_menit"].as_i64().unwrap_or(0);
    let nama = sesi_service::nama_guest(&sesi);
    logger::audit_json(
        operator,
        "BLACKOUT_RESOLVE_GUEST_LANJUT",
        &format!("{nama} pindah ke PC:{}", pc_baru.kode),
        None,
        "",
        "",
        json!({"sesi_id": sesi.id, "pc_baru": pc_baru.kode, "sisa_menit": sisa}),
    );
    Ok(json!({"pc_baru": pc_baru.kode, "sisa_menit": sisa, "nama_guest": nama}))
}
