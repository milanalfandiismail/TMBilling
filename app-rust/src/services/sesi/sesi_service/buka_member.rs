//! Buka sesi member dan sesi admin.

use serde_json::json;

use crate::models::sesi::Sesi;
use crate::repositories::{member as member_repo, pc as pc_repo, sesi as repo};
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};

use super::helper::{insert_sesi, SesiBaru};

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
