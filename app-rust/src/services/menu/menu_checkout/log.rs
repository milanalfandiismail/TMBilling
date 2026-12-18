//! Log stok menu: filter, paginasi, dan tanggal tersedia.

use super::super::tz_name;
use crate::repositories::menu as repo;
use crate::state::AppState;
use crate::utils::{time, validators};
use chrono::NaiveDate;
use serde_json::Value;

pub struct HasilLog {
    pub items: Vec<Value>,
    pub total: i64,
    pub page: i64,
    pub pages: i64,
    pub has_prev: bool,
    pub has_next: bool,
    pub operators: Vec<String>,
    pub dates: Vec<String>,
}

fn bukan_filter(v: Option<&str>) -> Option<String> {
    v.map(str::trim)
        .filter(|s| !s.is_empty())
        .filter(|s| !matches!(s.to_lowercase().as_str(), "all" | "semua" | "none"))
        .map(str::to_string)
}

fn angka_atau(v: Option<&str>, bawaan: i64) -> Value {
    v.and_then(|s| s.trim().parse::<i64>().ok())
        .map(Value::from)
        .unwrap_or(Value::from(bawaan))
}

pub async fn stock_logs(
    st: &AppState,
    tanggal: Option<&str>,
    menu_id: Option<&str>,
    operator: Option<&str>,
    search: Option<&str>,
    page: Option<&str>,
    per_page: Option<&str>,
) -> Result<HasilLog, String> {
    let tz = tz_name(st).await;
    let page = validators::int_range(&angka_atau(page, 1), 1, 100_000, "Halaman")?;
    let per_page = validators::int_range(&angka_atau(per_page, 15), 1, 100, "Jumlah per halaman")?;

    let rentang = match bukan_filter(tanggal) {
        Some(t) => {
            let d = NaiveDate::parse_from_str(&t, "%Y-%m-%d")
                .map_err(|_| "Tanggal tidak valid".to_string())?;
            Some(time::day_range_utc(d, &tz))
        }
        None => None,
    };
    let menu_filter = bukan_filter(menu_id)
        .and_then(|v| v.parse::<i64>().ok())
        .filter(|v| *v > 0);
    let operator_filter = bukan_filter(operator);
    let search_filter = bukan_filter(search);

    let filter = repo::FilterLog {
        start: rentang.as_ref().map(|r| r.0.as_str()),
        end: rentang.as_ref().map(|r| r.1.as_str()),
        menu_id: menu_filter,
        operator: operator_filter.as_deref(),
        search: search_filter.as_deref(),
    };
    let (rows, total) = repo::stock_logs_page(&st.pool, &filter, page, per_page)
        .await
        .map_err(|e| e.to_string())?;

    let facets = match st.stock_facets.get() {
        Some(f) => f,
        None => {
            let mut operators = repo::distinct_operators(&st.pool)
                .await
                .map_err(|e| e.to_string())?;
            operators.sort();
            let mut dates = repo::distinct_dates(&st.pool)
                .await
                .map_err(|e| e.to_string())?;
            dates.sort();
            dates.dedup();
            let f = crate::cache::facets::StockFacets { operators, dates };
            st.stock_facets.set(f.clone());
            f
        }
    };
    let operators = facets.operators;
    let mentah = facets.dates;
    let mut dates: Vec<String> = mentah
        .iter()
        .filter_map(|raw| chrono::NaiveDateTime::parse_from_str(raw, "%Y-%m-%d %H:%M:%S%.f").ok())
        .map(|utc| {
            chrono::DateTime::<chrono::Utc>::from_naive_utc_and_offset(utc, chrono::Utc)
                .with_timezone(&time::tz(&tz))
                .date_naive()
                .format("%Y-%m-%d")
                .to_string()
        })
        .collect();
    dates.sort();
    dates.dedup();
    dates.reverse();

    let pages = if total == 0 {
        0
    } else {
        (total + per_page - 1) / per_page
    };
    Ok(HasilLog {
        items: rows.iter().map(|r| r.to_json(&tz)).collect(),
        total,
        page,
        pages,
        has_prev: page > 1,
        has_next: page < pages,
        operators,
        dates,
    })
}

pub async fn log_dates(st: &AppState) -> Result<Vec<String>, String> {
    Ok(stock_logs(st, None, None, None, None, Some("1"), Some("1"))
        .await?
        .dates)
}
