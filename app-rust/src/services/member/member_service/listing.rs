use serde_json::{json, Value};

use super::helpers::{bentuk_json, sisa_sesi, terapkan_kadaluarsa};
use crate::repositories::{grup as grup_repo, member as repo, sesi as sesi_repo};
use crate::state::AppState;
use crate::utils::time::now_db;

pub struct ListQuery<'a> {
    pub q: Option<&'a str>,
    pub grup: Option<&'a str>,
    pub page: i64,
    pub per_page: i64,
    pub sort_by: &'a str,
    pub order: &'a str,
    pub include_arsip: bool,
}

pub async fn list(st: &AppState, params: ListQuery<'_>) -> Result<Value, String> {
    let ListQuery {
        q,
        grup,
        page,
        per_page,
        sort_by,
        order,
        include_arsip,
    } = params;
    let grup_id = match grup.map(str::trim).filter(|g| !g.is_empty()) {
        Some(raw) => match raw.parse::<i64>() {
            Ok(id) => Some(id),
            Err(_) => grup_repo::find_by_nama(&st.pool, raw)
                .await
                .map_err(|e| e.to_string())?
                .map(|g| g.id),
        },
        None => None,
    };
    let filter = repo::Filter {
        q: q.map(str::trim).filter(|s| !s.is_empty()),
        grup_id,
        aktif_only: !include_arsip,
    };
    let (rows, total) = repo::get_paginated(
        &st.pool,
        repo::Filter {
            q: filter.q,
            grup_id: filter.grup_id,
            aktif_only: filter.aktif_only,
        },
        sort_by,
        order,
        per_page,
        (page - 1).max(0) * per_page,
    )
    .await
    .map_err(|e| e.to_string())?;

    let sesi_aktif = sesi_repo::get_all_aktif(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    let now = now_db();
    let mut members = Vec::with_capacity(rows.len());
    for m in rows {
        let sisa = sesi_aktif
            .iter()
            .find(|s| s.member_id == Some(m.id) && s.tipe == "member")
            .map(|s| s.sisa_menit(now));
        members.push(bentuk_json(st, &m, sisa).await?);
    }

    let counts = repo::counts_by_grup(
        &st.pool,
        repo::Filter {
            q: filter.q,
            grup_id: None,
            aktif_only: filter.aktif_only,
        },
    )
    .await
    .map_err(|e| e.to_string())?;
    let mut grup_counts = serde_json::Map::new();
    for (gid, n) in counts {
        if let Some(gid) = gid {
            grup_counts.insert(gid.to_string(), json!(n));
        }
    }

    let pages = if per_page > 0 {
        (total + per_page - 1) / per_page
    } else {
        0
    };
    Ok(json!({
        "members": members,
        "total": total,
        "pages": pages,
        "current_page": page,
        "per_page": per_page,
        "has_next": page < pages,
        "has_prev": page > 1,
        "grup_counts": grup_counts,
    }))
}

/// `Ok(None)` bila member tidak ada (route membalas 404).
pub async fn detail(st: &AppState, id: i64) -> Result<Option<Value>, String> {
    let Some(mut m) = repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
    else {
        return Ok(None);
    };
    terapkan_kadaluarsa(&mut m, now_db());
    let sisa = sisa_sesi(&st.pool, id).await?;
    Ok(Some(bentuk_json(st, &m, sisa).await?))
}
