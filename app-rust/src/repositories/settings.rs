//! Pembacaan tabel `settings` (key-value) langsung dari pool.

use sqlx::SqlitePool;

/// Nilai setting; `default` dipakai bila baris tidak ada.
pub async fn get(pool: &SqlitePool, key: &str, default: &str) -> String {
    let row: Option<(String,)> = sqlx::query_as("SELECT value FROM settings WHERE key = ?")
        .bind(key)
        .fetch_optional(pool)
        .await
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, key, "gagal membaca setting");
            None
        });
    row.map(|r| r.0).unwrap_or_else(|| default.to_string())
}

/// `None` bila baris tidak ada (dipakai cache untuk cache negatif).
pub async fn find(pool: &SqlitePool, key: &str) -> Option<String> {
    let row: Option<(String,)> = sqlx::query_as("SELECT value FROM settings WHERE key = ?")
        .bind(key)
        .fetch_optional(pool)
        .await
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, key, "gagal membaca setting");
            None
        });
    row.map(|r| r.0)
}

pub async fn get_all(pool: &SqlitePool) -> std::collections::HashMap<String, String> {
    let rows: Vec<(String, String)> = sqlx::query_as("SELECT key, value FROM settings")
        .fetch_all(pool)
        .await
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, "gagal membaca seluruh setting");
            Vec::new()
        });
    rows.into_iter().collect()
}

pub async fn set(pool: &SqlitePool, key: &str, value: &str) -> anyhow::Result<()> {
    sqlx::query(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .bind(key)
    .bind(value)
    .execute(pool)
    .await?;
    Ok(())
}
