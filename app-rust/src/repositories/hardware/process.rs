//! Query dan penggantian daftar proses pada tabel `pc_process`.

use serde_json::Value;
use sqlx::SqlitePool;

pub async fn process_names(pool: &SqlitePool, pc_id: i64) -> Result<Vec<String>, sqlx::Error> {
    sqlx::query_scalar("SELECT name FROM pc_process WHERE pc_id = ?")
        .bind(pc_id)
        .fetch_all(pool)
        .await
}

pub async fn replace_processes(
    pool: &SqlitePool,
    pc_id: i64,
    rows: &[(String, String)],
) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query("DELETE FROM pc_process WHERE pc_id = ?")
        .bind(pc_id)
        .execute(&mut *tx)
        .await?;
    let now = crate::utils::time::db_str(crate::utils::time::now_db());
    for (name, title) in rows {
        sqlx::query("INSERT INTO pc_process (pc_id, name, title, last_update) VALUES (?, ?, ?, ?)")
            .bind(pc_id)
            .bind(name)
            .bind(title)
            .bind(&now)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    Ok(())
}

type PcProcessRow = (i64, i64, String, Option<String>, Option<String>);

pub async fn processes(pool: &SqlitePool, pc_id: i64) -> Result<Vec<Value>, sqlx::Error> {
    let rows: Vec<PcProcessRow> = sqlx::query_as(
        "SELECT id, pc_id, name, title, last_update FROM pc_process WHERE pc_id = ? ORDER BY name",
    )
    .bind(pc_id)
    .fetch_all(pool)
    .await?;
    Ok(rows
        .into_iter()
        .map(|(id, pc_id, name, title, upd)| {
            serde_json::json!({
                "id": id,
                "pc_id": pc_id,
                "name": name,
                "title": title,
                "last_update": upd,
            })
        })
        .collect())
}
