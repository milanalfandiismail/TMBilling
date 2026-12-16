use crate::repositories::{member as repo, sesi as sesi_repo};
use crate::services::mikrotik::mikrotik_service::sync_member;
use crate::state::AppState;
use crate::utils::logger;

pub async fn archive(st: &AppState, id: i64, operator: &str) -> Result<Option<bool>, String> {
    let _guard = st.write().await;
    let Some(m) = repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Ok(None);
    };
    if sesi_repo::get_aktif_by_member(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("Member sedang bermain, tidak bisa diarsipkan".into());
    }
    if !m.aktif {
        return Ok(Some(true));
    }
    repo::set_aktif(&st.pool, id, false)
        .await
        .map_err(|e| e.to_string())?;
    logger::rec(
        operator,
        "ARSIP_MEMBER",
        &format!("Member {} diarsipkan", m.username),
    );
    Ok(Some(true))
}

pub async fn restore(st: &AppState, id: i64, operator: &str) -> Result<Option<String>, String> {
    let _guard = st.write().await;
    let Some(m) = repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Ok(None);
    };
    if m.aktif {
        return Err("Member tidak dalam arsip".into());
    }
    repo::set_aktif(&st.pool, id, true)
        .await
        .map_err(|e| e.to_string())?;
    logger::rec(
        operator,
        "RESTORE_MEMBER",
        &format!("Member {} dipulihkan", m.username),
    );
    Ok(Some(m.username))
}

pub async fn delete(st: &AppState, id: i64, operator: &str) -> Result<Option<String>, String> {
    let _guard = st.write().await;
    let Some(m) = repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Ok(None);
    };
    if sesi_repo::get_aktif_by_member(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("Member sedang bermain, tidak bisa dihapus".into());
    }
    sqlx::query("UPDATE sesi SET member_id = NULL WHERE member_id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query("UPDATE transaksi SET member_id = NULL WHERE member_id = ?")
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    repo::delete(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    logger::rec(
        operator,
        "DELETE_MEMBER",
        &format!("Member {} dihapus permanen", m.username),
    );
    sync_member(st, "delete", m.username.clone(), None).await;
    Ok(Some(m.username))
}
