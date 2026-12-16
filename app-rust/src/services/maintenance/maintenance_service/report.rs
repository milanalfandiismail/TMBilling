use serde_json::{json, Value};

use super::common::{galat, salah, Hasil};
use crate::repositories::maintenance as repo;
use crate::state::AppState;
use crate::utils::time;

pub async fn report(st: &AppState, q: &Value) -> Hasil<Value> {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let tz_copy = tz.clone();
    let tanggal = |kunci: &str| -> Hasil<Option<String>> {
        match q
            .get(kunci)
            .and_then(|v| v.as_str())
            .filter(|s| !s.is_empty())
        {
            None => Ok(None),
            Some(v) => {
                let d = chrono::NaiveDate::parse_from_str(v, "%Y-%m-%d")
                    .map_err(|_| salah("Format tanggal salah. Gunakan YYYY-MM-DD"))?;
                let (mulai, _) = time::day_range_utc(d, &tz_copy);
                let (_, akhir) = time::day_range_utc(d, &tz_copy);
                Ok(if kunci == "start_date" {
                    Some(mulai)
                } else {
                    Some(akhir)
                })
            }
        }
    };
    let mut start = tanggal("start_date")?;
    let mut end = tanggal("end_date")?;
    if let Some(v) = q.get("tanggal").and_then(|v| v.as_str()).map(str::trim) {
        if !v.is_empty() && !matches!(v.to_lowercase().as_str(), "all" | "semua" | "none") {
            let d = chrono::NaiveDate::parse_from_str(v, "%Y-%m-%d")
                .map_err(|_| salah("Format tanggal salah. Gunakan YYYY-MM-DD"))?;
            let (mulai, akhir) = time::day_range_utc(d, &tz);
            start = Some(mulai);
            end = Some(akhir);
        }
    }
    let pc_id = q.get("pc_id").and_then(|v| {
        v.as_i64()
            .or_else(|| v.as_str().and_then(|s| s.trim().parse().ok()))
    });
    let grup = q
        .get("grup")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty());
    let kategori = q
        .get("kategori")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty());
    let page = q.get("page").and_then(|v| v.as_i64()).unwrap_or(1).max(1);
    let per_page = q
        .get("per_page")
        .and_then(|v| v.as_i64())
        .unwrap_or(5)
        .clamp(1, 100);

    let (total, biaya, per_kategori, baris) = repo::report(
        &st.pool,
        start.as_deref(),
        end.as_deref(),
        pc_id,
        grup,
        kategori,
    )
    .await
    .map_err(galat)?;

    let pages = ((total + per_page - 1) / per_page).max(1);
    let mulai = ((page - 1) * per_page) as usize;
    let halaman: Vec<Value> = baris
        .iter()
        .skip(mulai)
        .take(per_page as usize)
        .map(|t| t.to_json(&tz))
        .collect();

    let mut breakdown = serde_json::Map::new();
    for nama in ["HARDWARE", "SOFTWARE", "JARINGAN", "LAINNYA"] {
        breakdown.insert(nama.to_string(), json!(0));
    }
    for (nama, jumlah) in per_kategori {
        breakdown.insert(nama, json!(jumlah));
    }
    let breakdown = Value::Object(breakdown);
    let mut per_pc: std::collections::HashMap<String, i64> = std::collections::HashMap::new();
    for t in &baris {
        *per_pc
            .entry(t.pc_kode.clone().unwrap_or_else(|| "N/A".into()))
            .or_insert(0) += 1;
    }
    let mut teratas: Vec<(String, i64)> = per_pc.into_iter().collect();
    teratas.sort_by_key(|b| std::cmp::Reverse(b.1));
    teratas.truncate(5);

    Ok(json!({
        "list_tiket": halaman,
        "total_biaya": biaya,
        "total_kasus": total,
        "rata_rata_biaya": if total > 0 { biaya / total } else { 0 },
        "breakdown_kategori": breakdown,
        "pc_paling_sering_rusak": teratas.iter().map(|(k, v)| json!({"pc_kode": k, "jumlah": v})).collect::<Vec<_>>(),
        "pagination": {"page": page, "per_page": per_page, "total": total, "pages": pages},
    }))
}
