//! Konfigurasi MikroTik (satu baris / singleton).

use sqlx::SqlitePool;

#[derive(sqlx::FromRow, Clone)]
pub struct MikroTikConfig {
    pub id: i64,
    pub enabled: bool,
    pub host: Option<String>,
    pub port: i64,
    pub username: Option<String>,
    pub password: Option<String>,
    pub hotspot_profile: Option<String>,
}

pub async fn get_instance(pool: &SqlitePool) -> Result<MikroTikConfig, sqlx::Error> {
    if let Some(c) = sqlx::query_as::<_, MikroTikConfig>(
        "SELECT id, enabled, host, port, username, password, hotspot_profile FROM mikrotik_config LIMIT 1",
    )
    .fetch_optional(pool)
    .await?
    {
        return Ok(c);
    }
    sqlx::query(
        "INSERT INTO mikrotik_config (enabled, host, port, username, password, hotspot_profile)
         VALUES (0, '', 8728, '', '', 'default')",
    )
    .execute(pool)
    .await?;
    sqlx::query_as::<_, MikroTikConfig>(
        "SELECT id, enabled, host, port, username, password, hotspot_profile FROM mikrotik_config LIMIT 1",
    )
    .fetch_one(pool)
    .await
}

pub struct SaveConfig<'a> {
    pub id: i64,
    pub enabled: bool,
    pub host: &'a str,
    pub port: i64,
    pub username: &'a str,
    pub password: Option<&'a str>,
    pub profile: &'a str,
}

pub async fn save(pool: &SqlitePool, cfg: SaveConfig<'_>) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE mikrotik_config SET enabled = ?, host = ?, port = ?, username = ?,
            hotspot_profile = ? WHERE id = ?",
    )
    .bind(cfg.enabled)
    .bind(cfg.host)
    .bind(cfg.port)
    .bind(cfg.username)
    .bind(cfg.profile)
    .bind(cfg.id)
    .execute(pool)
    .await?;
    if let Some(p) = cfg.password {
        sqlx::query("UPDATE mikrotik_config SET password = ? WHERE id = ?")
            .bind(p)
            .bind(cfg.id)
            .execute(pool)
            .await?;
    }
    Ok(())
}
