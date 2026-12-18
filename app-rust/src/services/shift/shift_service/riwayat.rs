use serde_json::{json, Value};

use crate::repositories::shift as repo;
use crate::state::AppState;

pub async fn history(
    st: &AppState,
    kasir_id: Option<i64>,
    limit: i64,
    offset: i64,
    tanggal_mulai: Option<&str>,
    tanggal_selesai: Option<&str>,
) -> Result<Value, String> {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let mulai = match tanggal_mulai.map(str::trim).filter(|s| !s.is_empty()) {
        Some(raw) => Some(crate::utils::time::day_range_utc(parse_tanggal(raw)?, &tz).0),
        None => None,
    };
    let selesai = match tanggal_selesai.map(str::trim).filter(|s| !s.is_empty()) {
        Some(raw) => Some(crate::utils::time::day_range_utc(parse_tanggal(raw)?, &tz).0),
        None => None,
    };

    let (rows, total) = repo::history(
        &st.pool,
        kasir_id,
        mulai.as_deref(),
        selesai.as_deref(),
        limit,
        offset,
    )
    .await
    .map_err(|e| e.to_string())?;
    Ok(json!({
        "data": rows.iter().map(|s| s.to_json(&tz)).collect::<Vec<_>>(),
        "total": total,
    }))
}

pub async fn kasir_list(st: &AppState) -> Result<Value, String> {
    let rows = sqlx::query_as::<_, (i64, String, Option<String>)>(
        "SELECT id, username, nama_lengkap FROM user WHERE role = 'kasir' AND COALESCE(aktif, 1) = 1 \
         ORDER BY username",
    )
    .fetch_all(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    Ok(json!({
        "kasir": rows
            .into_iter()
            .map(|(id, username, nama)| json!({
                "id": id,
                "nama": nama.filter(|n| !n.is_empty()).unwrap_or_else(|| username.clone()),
                "username": username,
            }))
            .collect::<Vec<_>>(),
    }))
}

fn parse_tanggal(raw: &str) -> Result<chrono::NaiveDate, String> {
    chrono::NaiveDate::parse_from_str(raw, "%Y-%m-%d")
        .map_err(|_| format!("Format tanggal tidak valid: {raw}"))
}
