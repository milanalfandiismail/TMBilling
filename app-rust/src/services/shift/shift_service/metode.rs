use sqlx::SqlitePool;

fn norm_metode(raw: Option<String>) -> String {
    match raw {
        Some(m) if !m.is_empty() && m != "Cash" && m != "Tunai" && m != "None" => m,
        _ => "Tunai".into(),
    }
}

pub(super) async fn scalar(
    pool: &SqlitePool,
    sql: &str,
    awal: &str,
    akhir: &str,
) -> Result<i64, String> {
    let nilai = sqlx::query_scalar::<_, Option<i64>>(sql)
        .bind(awal)
        .bind(akhir)
        .fetch_one(pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(nilai.unwrap_or(0))
}

pub(super) async fn grouped(
    pool: &SqlitePool,
    sql: &str,
    awal: &str,
    akhir: &str,
) -> Result<Vec<(String, i64)>, String> {
    let rows = sqlx::query_as::<_, (Option<String>, Option<i64>)>(sql)
        .bind(awal)
        .bind(akhir)
        .fetch_all(pool)
        .await
        .map_err(|e| e.to_string())?;
    let mut map: std::collections::HashMap<String, i64> = std::collections::HashMap::new();
    for (m, total) in rows {
        *map.entry(norm_metode(m)).or_insert(0) += total.unwrap_or(0);
    }
    Ok(map.into_iter().collect())
}

pub(super) fn metode_terkonfigurasi(raw: Option<String>) -> Vec<String> {
    raw.unwrap_or_else(|| "Tunai, QRIS".into())
        .split(',')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
        .collect()
}
