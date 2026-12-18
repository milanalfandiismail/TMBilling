use chrono::NaiveDateTime;

use crate::models::sesi::Sesi;
use crate::repositories::member as member_repo;
use crate::state::AppState;
use crate::utils::time::now_db;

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
