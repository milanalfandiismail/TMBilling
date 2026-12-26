use serde_json::json;

use super::helpers::{grup_info, tambah_saldo, terapkan_kadaluarsa};
use crate::repositories::{member as repo, paket as paket_repo, sesi as sesi_repo};
use crate::services::menu::menu_service;
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::idempotency;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};
use crate::utils::validators::int_range;

/// Top-up satu atau beberapa paket dalam satu commit.
pub async fn tambah_waktu(
    st: &AppState,
    member_id: i64,
    selections: &[(i64, i64)],
    metode: Option<&str>,
    operator: &str,
    client_request_id: Option<&str>,
) -> Result<(), String> {
    let guard = idempotency::IdempotencyGuard::acquire(client_request_id)?;
    let _guard = st.write().await;
    let metode = menu_service::metode_pembayaran(st, metode).await?;
    let Some(mut member) = repo::get_by_id(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Err("Member tidak ditemukan".into());
    };
    let now = now_db();
    terapkan_kadaluarsa(&mut member, now);
    if let Some(sesi) = sesi_repo::get_aktif_by_member(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?
    {
        let _ = sesi;
        return Err("Member sedang bermain. Gunakan tombol '+Waktu' di dashboard PC.".into());
    }

    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let mut pakets = Vec::with_capacity(selections.len());
    for (paket_id, _) in selections {
        let paket = paket_repo::get_by_id(&st.pool, *paket_id)
            .await
            .map_err(|e| e.to_string())?
            .ok_or("Paket tidak ditemukan")?;
        pakets.push(paket);
    }

    let operator_id = nota::user_id(&st.pool, operator).await;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let mut total_menit = 0i64;
    let mut rincian = Vec::new();

    for ((_, qty), paket) in selections.iter().zip(pakets) {
        let qty = int_range(&json!(qty), 1, 100, "Kuantitas paket")?;
        if !paket.active() {
            return Err("Paket tidak aktif".into());
        }
        if paket.grup_id != Some(member.grup_id) {
            let nama_paket = paket
                .grup_nama
                .clone()
                .unwrap_or_else(|| "reguler".into())
                .to_uppercase();
            let nama_member = grup_info(&st.pool, member.grup_id)
                .await?
                .nama
                .to_uppercase();
            return Err(format!(
                "Paket grup {nama_paket}, member grup {nama_member}"
            ));
        }
        let menit = paket.durasi_menit * qty;
        let harga = paket.harga * qty;
        let hari = paket.kadaluarsa_hari.unwrap_or(30) * qty;
        let saldo_sebelum = member.waktu_tersimpan;
        tambah_saldo(&mut member, menit, hari, now);
        total_menit += menit;
        rincian.push((
            paket.nama.clone(),
            menit,
            harga,
            saldo_sebelum,
            member.waktu_tersimpan,
        ));

        let no_nota = nota::generate_nota(&st.pool, &tz).await;
        sqlx::query(
            "INSERT INTO transaksi (member_id, paket_id, user_id, jenis, jumlah, menit, keterangan, \
             dibuat_pada, no_nota, is_refunded, metode_pembayaran, operator) \
             VALUES (?, ?, ?, 'beli_paket_member', ?, ?, ?, ?, ?, 0, ?, ?)",
        )
        .bind(member_id)
        .bind(paket.id)
        .bind(operator_id)
        .bind(harga)
        .bind(menit)
        .bind(format!("Beli paket '{}' x{qty} oleh {}", paket.nama, member.username))
        .bind(db_str(now))
        .bind(&no_nota)
        .bind(Some(metode.as_str()))
        .bind(operator)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
        if let Some(last) = rincian.last_mut() {
            last.0 = format!("{no_nota}|{}", last.0);
        }
    }

    sqlx::query("UPDATE member SET waktu_tersimpan = ?, kadaluarsa_pada = ? WHERE id = ?")
        .bind(member.waktu_tersimpan)
        .bind(member.kadaluarsa_pada.as_deref())
        .bind(member_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;
    guard.commit();

    logger::rec(
        operator,
        "TAMBAH_WAKTU",
        &format!("Member:{} | +{total_menit}m", member.username),
    );
    for (gabung, menit, harga, _before, _after) in rincian {
        let (no_nota, paket) = gabung.split_once('|').unwrap_or((gabung.as_str(), ""));
        logger::rec(
            operator,
            "TRANSAKSI",
            &format!(
                "Nota:{no_nota} | Member:{} | +{menit}m | Rp {harga} ({paket})",
                member.username
            ),
        );
    }
    Ok(())
}
