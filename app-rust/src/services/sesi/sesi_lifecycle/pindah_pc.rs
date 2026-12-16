use serde_json::json;

use crate::repositories::{pc as pc_repo, sesi as repo};
use crate::services::transaksi as nota;
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};

use super::super::{insert_sesi, insert_transaksi, update_saldo_pemakai, SesiBaru};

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
