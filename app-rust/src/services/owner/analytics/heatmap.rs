use crate::state::AppState;
use crate::utils::time;
use chrono::Timelike;

pub(super) async fn heatmap_jam_sibuk(
    st: &AppState,
    tzname: &str,
    lo: &str,
    hi: &str,
) -> Result<(Vec<String>, Vec<f64>), String> {
    // 2. Heatmap jam sibuk.
    let mut per_jam = [0i64; 24];
    let baris: Vec<(Option<String>,)> =
        sqlx::query_as("SELECT mulai_pada FROM sesi WHERE mulai_pada >= ? AND mulai_pada < ?")
            .bind(lo)
            .bind(hi)
            .fetch_all(&st.pool)
            .await
            .map_err(|e| e.to_string())?;
    for (waktu,) in baris {
        if let Some(dt) = waktu.as_deref().and_then(time::parse_dt) {
            let jam = chrono::DateTime::<chrono::Utc>::from_naive_utc_and_offset(dt, chrono::Utc)
                .with_timezone(&time::tz(tzname))
                .hour();
            per_jam[jam as usize] += 1;
        }
    }
    let maks = per_jam.iter().copied().max().unwrap_or(0).max(1) as f64;
    let jam_labels: Vec<String> = (0..24).map(|j| format!("{j:02}:00")).collect();
    let jam_data: Vec<f64> = per_jam
        .iter()
        .map(|c| ((*c as f64 / maks) * 1000.0).round() / 10.0)
        .collect();
    Ok((jam_labels, jam_data))
}
