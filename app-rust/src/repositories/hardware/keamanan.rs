//! Status keamanan dan pembersihan baris `hardware_monitor`.

use sqlx::SqlitePool;

pub struct Keamanan<'a> {
    pub baseline: Option<&'a str>,
    pub current_specs: Option<&'a str>,
    pub mismatch: bool,
    pub desc: Option<&'a str>,
    pub mismatch_time: Option<&'a str>,
    pub cctv_window: Option<&'a str>,
    pub last_sync: Option<&'a str>,
}

pub async fn set_keamanan(pool: &SqlitePool, id: i64, k: &Keamanan<'_>) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE hardware_monitor SET hardware_baseline = ?, hardware_current_specs = ?, \
hardware_mismatch = ?, hardware_mismatch_desc = ?, hardware_mismatch_time = ?, \
hardware_cctv_window = ?, hardware_last_sync = ? WHERE id = ?",
    )
    .bind(k.baseline)
    .bind(k.current_specs)
    .bind(k.mismatch)
    .bind(k.desc)
    .bind(k.mismatch_time)
    .bind(k.cctv_window)
    .bind(k.last_sync)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn delete_by_id(pool: &SqlitePool, id: i64) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM hardware_monitor WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn last_update(pool: &SqlitePool, pc_id: i64) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT last_update FROM hardware_monitor WHERE pc_id = ? ORDER BY id DESC LIMIT 1",
    )
    .bind(pc_id)
    .fetch_optional(pool)
    .await
}
