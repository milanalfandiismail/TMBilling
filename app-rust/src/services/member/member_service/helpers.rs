use chrono::{Duration, NaiveDateTime};
use serde_json::Value;
use sqlx::SqlitePool;

use crate::models::member::Member;
use crate::repositories::{grup as grup_repo, sesi as sesi_repo};
use crate::state::AppState;
use crate::utils::time::{db_str, now_db, parse_dt};

pub(super) struct GrupInfo {
    pub(super) nama: String,
    pub(super) warna: String,
}

pub(super) async fn grup_info(pool: &SqlitePool, id: i64) -> Result<GrupInfo, String> {
    let grup = grup_repo::get_by_id(pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Grup member tidak valid")?;
    Ok(GrupInfo {
        nama: grup.nama,
        warna: grup.warna.clone().unwrap_or_else(|| "#888888".into()),
    })
}

/// Member hangus: saldo dipaksa 0 dan tanggal kadaluarsa dibersihkan.
pub(super) fn terapkan_kadaluarsa(m: &mut Member, now: NaiveDateTime) {
    if m.kadaluarsa(now) {
        m.waktu_tersimpan = 0;
        m.kadaluarsa_pada = None;
    }
}

pub(super) fn tambah_saldo(m: &mut Member, menit: i64, hari: i64, now: NaiveDateTime) {
    let sebelum = m.waktu_tersimpan;
    m.waktu_tersimpan += menit;
    let baru = now + Duration::days(hari.max(0));
    let kadaluarsa = match (
        sebelum == 0,
        m.kadaluarsa_pada.as_deref().and_then(parse_dt),
    ) {
        (true, _) => baru,
        (false, Some(exp)) => exp.max(now) + Duration::days(hari.max(0)),
        (false, None) => baru,
    };
    m.kadaluarsa_pada = Some(db_str(kadaluarsa));
}

pub(super) async fn sisa_sesi(pool: &SqlitePool, member_id: i64) -> Result<Option<i64>, String> {
    let sesi = sesi_repo::get_aktif_by_member(pool, member_id)
        .await
        .map_err(|e| e.to_string())?;
    Ok(sesi.map(|s| s.sisa_menit(now_db())))
}

pub(super) async fn bentuk_json(
    st: &AppState,
    m: &Member,
    sisa: Option<i64>,
) -> Result<Value, String> {
    let grup = grup_info(&st.pool, m.grup_id).await?;
    let kadaluarsa = m.kadaluarsa(now_db());
    let waktu = if kadaluarsa {
        0
    } else {
        sisa.unwrap_or(m.waktu_tersimpan).max(0)
    };
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let mut v = m.to_json(Some(&grup.nama), Some(&grup.warna), waktu, tz.as_str());
    if let Some(o) = v.as_object_mut() {
        o.insert("kadaluarsa".to_string(), Value::Bool(kadaluarsa));
    }
    Ok(v)
}
