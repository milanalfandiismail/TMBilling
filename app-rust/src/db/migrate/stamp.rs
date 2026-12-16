use super::HEAD_REVISION;
use anyhow::Result;

pub(super) async fn stamp(pool: &mut sqlx::SqliteConnection) -> Result<()> {
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS alembic_version (\
         version_num VARCHAR(32) NOT NULL, \
         CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num))",
    )
    .execute(&mut *pool)
    .await?;
    sqlx::query("DELETE FROM alembic_version")
        .execute(&mut *pool)
        .await?;
    sqlx::query("INSERT INTO alembic_version (version_num) VALUES (?)")
        .bind(HEAD_REVISION)
        .execute(&mut *pool)
        .await?;
    Ok(())
}
