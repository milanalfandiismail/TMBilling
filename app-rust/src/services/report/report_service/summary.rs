use serde_json::{json, Value};

use super::types::Hasil;
use crate::repositories::{
    menu as menu_repo, sesi as sesi_repo, transaksi as trx_repo, user as user_repo,
};
use crate::state::AppState;
use crate::utils::time;

pub async fn harian(st: &AppState, kasir_id: Option<i64>) -> Hasil<Value> {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let hari_ini = time::today_local(&tz).format("%Y-%m-%d").to_string();
    let (billing, refund, kantin, total_sesi, aktif) = tokio::join!(
        trx_repo::total_pemasukan(&st.pool, Some(&hari_ini), kasir_id, None, &tz),
        trx_repo::total_refund(&st.pool, Some(&hari_ini), kasir_id, None, &tz),
        menu_repo::total_pemasukan_by_date(&st.pool, Some(&hari_ini), kasir_id, None, &tz),
        sesi_repo::count_by_date(&st.pool, &hari_ini, &tz),
        sesi_repo::count_aktif(&st.pool),
    );
    let (billing, refund, kantin, total_sesi, aktif) =
        (billing?, refund?, kantin?, total_sesi?, aktif?);
    Ok(json!({
        "tanggal": hari_ini,
        "total_pendapatan": billing - refund + kantin,
        "total_billing": billing - refund,
        "total_kantin": kantin,
        "total_sesi": total_sesi,
        "sesi_aktif": aktif,
    }))
}

pub async fn tanggal_list(st: &AppState) -> Hasil<Value> {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let tanggal = sesi_repo::distinct_tanggal(&st.pool, &tz).await?;
    Ok(json!({ "tanggal": tanggal }))
}

pub async fn kasir_list(st: &AppState, kasir_id: i64, role: &str) -> Hasil<Value> {
    if role != "admin" {
        let u = user_repo::get_by_id(&st.pool, kasir_id).await?;
        let satu = u
            .map(|u| {
                json!({
                    "id": u.id.to_string(),
                    "nama": u.nama_lengkap.clone().filter(|s| !s.is_empty()).unwrap_or(u.username.clone()),
                })
            })
            .into_iter()
            .collect::<Vec<_>>();
        return Ok(json!({ "kasir": satu }));
    }
    let users = user_repo::get_all(&st.pool, true).await?;
    let mut hasil: Vec<Value> = users
        .iter()
        .map(|u| {
            json!({
                "id": u.id.to_string(),
                "nama": format!("{} (Lokal)", u.nama_lengkap.clone().filter(|s| !s.is_empty()).unwrap_or(u.username.clone())),
            })
        })
        .collect();
    for op in trx_repo::distinct_remote_operators(&st.pool).await? {
        hasil.push(json!({ "id": format!("operator:{op}"), "nama": op }));
    }
    Ok(json!({ "kasir": hasil }))
}
