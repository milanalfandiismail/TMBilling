use serde_json::{json, Value};

use crate::repositories::{member as member_repo, sesi as repo};
use crate::state::AppState;
use crate::utils::logger;
use crate::utils::time::{db_str, now_db};

pub async fn resolve_member(st: &AppState, sesi_id: i64, operator: &str) -> Result<Value, String> {
    let _guard = st.write().await;
    let sesi = repo::get_by_id(&st.pool, sesi_id)
        .await
        .map_err(|e| e.to_string())?
        .filter(|s| s.tipe == "member" && s.is_blackout_suspect && !s.is_blackout_resolved)
        .ok_or("Sesi tidak valid untuk di-resolve")?;
    let member_id = sesi.member_id.ok_or("Sesi tidak valid untuk di-resolve")?;
    if repo::get_aktif_by_member(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("Member masih punya sesi aktif; selesaikan sesi itu dulu".into());
    }
    let Some(member) = member_repo::get_by_id(&st.pool, member_id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Err("Sesi tidak valid untuk di-resolve".into());
    };
    let now = now_db();
    let saldo = if member.kadaluarsa(now) {
        0
    } else {
        sesi.sisa_menit_saat_mati
    };
    let user_id = crate::services::transaksi::user_id(&st.pool, operator).await;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    sqlx::query("UPDATE member SET waktu_tersimpan = ? WHERE id = ?")
        .bind(saldo)
        .bind(member_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query("UPDATE sesi SET is_blackout_resolved = 1, waktu_resolved = ? WHERE id = ?")
        .bind(db_str(now))
        .bind(sesi.id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query(
        "INSERT INTO transaksi (sesi_id, member_id, user_id, jenis, jumlah, menit, keterangan, \
         dibuat_pada, is_refunded, operator) VALUES (?, ?, ?, 'blackout_refund', 0, ?, ?, ?, 0, ?)",
    )
    .bind(sesi.id)
    .bind(member_id)
    .bind(user_id)
    .bind(saldo)
    .bind(format!("Refund blackout: {saldo}m ke {}", member.username))
    .bind(db_str(now))
    .bind(operator)
    .execute(&mut *tx)
    .await
    .map_err(|e| e.to_string())?;
    tx.commit().await.map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "BLACKOUT_RESOLVE_MEMBER",
        &format!("Member:{} | Saldo: {saldo}m", member.username),
        None,
        "",
        "",
        json!({"sesi_id": sesi.id, "saldo": saldo}),
    );
    Ok(json!({"saldo_kembali": saldo, "username": member.username}))
}
