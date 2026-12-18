use serde_json::json;

use super::types::{Hasil, Salah};
use crate::repositories::{menu as menu_repo, sesi as sesi_repo, transaksi as trx_repo};
use crate::state::AppState;
use crate::utils::{logger, time};

const JENIS_TERKUNCI: [&str; 6] = [
    "beli_paket_guest",
    "beli_paket_member",
    "tambah_waktu_sesi",
    "tambah_waktu_guest",
    "refund_paket",
    "blackout_refund",
];

pub async fn delete_transaction(st: &AppState, id: i64, operator: &str) -> Hasil<bool> {
    let t = trx_repo::get_by_id(&st.pool, id).await?;
    if let Some(t) = &t {
        if JENIS_TERKUNCI.contains(&t.jenis.as_str()) {
            return Err(Salah::baru(
                400,
                "Nota paket tidak bisa dihapus. Gunakan Refund agar saldo member ikut kembali.",
            ));
        }
    }
    let t = match t {
        Some(t) => t,
        None => return Ok(false),
    };
    let nota = t.no_nota.clone().unwrap_or_else(|| format!("ID:{id}"));
    let hapus = {
        let _lock = st.write().await;
        trx_repo::delete_by_id(&st.pool, id).await?
    };
    if hapus {
        logger::audit_json(
            operator,
            "DELETE_STRUK",
            &format!("Struk {nota} dihapus permanen"),
            None,
            "-",
            "-",
            json!({"no_nota": t.no_nota, "total": t.jumlah, "jenis": t.jenis}),
        );
    }
    Ok(hapus)
}

pub async fn clear_all_transactions(st: &AppState, operator: &str) -> Hasil<()> {
    if !sesi_repo::get_all_aktif(&st.pool).await?.is_empty() {
        return Err(Salah::baru(
            400,
            "Tutup semua sesi aktif sebelum menghapus riwayat",
        ));
    }
    let _lock = st.write().await;
    let trx = trx_repo::delete_all(&st.pool).await?;
    let menu = menu_repo::delete_all_transaksi(&st.pool).await?;
    let sesi = sesi_repo::delete_history(&st.pool).await?;
    logger::audit_json(
        operator,
        "CLEAR_ALL_HISTORY",
        &format!("Seluruh riwayat dikosongkan ({trx} transaksi, {menu} kantin, {sesi} sesi)"),
        None,
        "-",
        "-",
        json!({"transaksi_dihapus": trx, "menu_dihapus": menu, "sesi_dihapus": sesi}),
    );
    Ok(())
}

pub async fn clear_transactions_by_date(st: &AppState, tanggal: &str, operator: &str) -> Hasil<()> {
    let tanggal = tanggal.trim().to_string();
    let hari = chrono::NaiveDate::parse_from_str(&tanggal, "%Y-%m-%d")
        .map_err(|_| Salah::baru(400, "Format tanggal salah. Gunakan YYYY-MM-DD"))?;
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let (_, target_end) = time::day_range_utc(hari, &tz);
    let _lock = st.write().await;
    for (_, mulai) in sesi_repo::mulai_pada_aktif(&st.pool).await? {
        if let Some(m) = mulai.as_deref().and_then(time::parse_dt) {
            if time::db_str(m) < target_end {
                return Err(Salah::baru(
                    400,
                    "Tutup semua sesi aktif sebelum menghapus riwayat tanggal ini",
                ));
            }
        }
    }
    let trx = trx_repo::delete_by_date(&st.pool, &tanggal, &tz).await?;
    let menu = menu_repo::delete_transaksi_by_date(&st.pool, &tanggal, &tz).await?;
    let sesi = sesi_repo::delete_history_by_date(&st.pool, &tanggal, &tz).await?;
    logger::audit_json(
        operator,
        "CLEAR_TANGGAL",
        &format!("Riwayat tanggal {tanggal} dihapus ({trx} transaksi, {menu} kantin, {sesi} sesi)"),
        None,
        "-",
        "-",
        json!({"tanggal_target": tanggal, "transaksi_dihapus": trx, "menu_dihapus": menu, "sesi_dihapus": sesi}),
    );
    Ok(())
}
