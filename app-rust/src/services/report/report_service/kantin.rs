use serde_json::{json, Map, Value};

use super::types::{pagination_args, parse_tanggal, Hasil};
use crate::repositories::menu as menu_repo;
use crate::state::AppState;
use crate::utils::time;

pub async fn kantin(
    st: &AppState,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    page: Option<i64>,
    per_page: Option<i64>,
    metode: Option<&str>,
    q: Option<&str>,
) -> Hasil<Value> {
    let tanggal = parse_tanggal(tanggal)?;
    let (page, per) = pagination_args(page, per_page, 12)?;
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let rows = menu_repo::transactions_by_date(&st.pool, tanggal.as_deref(), kasir_id, metode, &tz)
        .await?;

    // Kelompokkan per nota supaya satu baris = satu pesanan.
    let kata = q.unwrap_or("").to_lowercase();
    let mut urutan: Vec<String> = Vec::new();
    let mut grup: std::collections::HashMap<String, (Value, Vec<Value>, i64)> =
        std::collections::HashMap::new();
    for r in &rows {
        let nota = if r.no_nota.is_empty() {
            format!("ID-{}", r.id)
        } else {
            r.no_nota.clone()
        };
        let nama = r
            .menu_nama
            .clone()
            .unwrap_or_else(|| "Menu Terhapus".into());
        if !kata.is_empty()
            && !nama.to_lowercase().contains(&kata)
            && !nota.to_lowercase().contains(&kata)
        {
            continue;
        }
        let entri = grup.entry(nota.clone()).or_insert_with(|| {
            urutan.push(nota.clone());
            (
                json!({
                    "id": r.id,
                    "no_nota": nota,
                    "tanggal": r.tanggal.map(|d| time::format_display(d, &tz)).unwrap_or_default(),
                    "pc_kode": r.pc_kode.clone().unwrap_or_else(|| "-".into()),
                    "kasir": r.kasir_nama.clone().or(r.operator.clone()).unwrap_or_else(|| "Kasir".into()),
                    "kasir_nama": r.kasir_nama.clone().or(r.operator.clone()).unwrap_or_else(|| "Kasir".into()),
                    "waktu": r.tanggal.map(|d| time::format_display(d, &tz)).unwrap_or_default(),
                    "metode_pembayaran": r.metode_pembayaran.clone().unwrap_or_else(|| "Tunai".into()),
                    "tunai": r.tunai,
                    "kembalian": r.kembalian,
                }),
                Vec::new(),
                0,
            )
        });
        entri.1.push(json!({
            "nama": nama,
            "menu": nama,
            "menu_nama": nama,
            "jumlah": r.jumlah,
            "harga": r.menu_harga,
            "harga_satuan": r.menu_harga,
            "total_harga": r.total_harga,
        }));
        entri.2 += r.total_harga;
    }

    let total_nota = urutan.len() as i64;
    let total_pendapatan: i64 = grup.values().map(|g| g.2).sum();
    let mut breakdown: std::collections::BTreeMap<String, (i64, i64)> =
        std::collections::BTreeMap::new();
    for (meta, _items, total) in grup.values() {
        let metode = match meta.get("metode_pembayaran").and_then(Value::as_str) {
            None | Some("") | Some("Cash") => "Tunai".to_string(),
            Some(m) => m.to_string(),
        };
        let entri = breakdown.entry(metode).or_insert((0, 0));
        entri.0 += 1;
        entri.1 += *total;
    }
    let breakdown_map: Map<String, Value> = breakdown
        .into_iter()
        .map(|(metode, (count, total))| (metode, json!({"count": count, "total": total})))
        .collect();
    let start = ((page - 1) * per).max(0) as usize;
    let data: Vec<Value> = urutan
        .iter()
        .skip(start)
        .take(per as usize)
        .filter_map(|n| {
            grup.get(n).map(|(meta, items, total)| {
                let mut v: Map<String, Value> = meta.as_object().cloned().unwrap_or_default();
                v.insert("items".into(), Value::Array(items.clone()));
                v.insert("items_detail".into(), Value::Array(items.clone()));
                let nama_gabung = items
                    .iter()
                    .filter_map(|i| i.get("nama").and_then(|n| n.as_str()))
                    .collect::<Vec<_>>()
                    .join(", ");
                v.insert("menu_nama".into(), json!(nama_gabung));
                let total_qty: i64 = items
                    .iter()
                    .filter_map(|i| i.get("jumlah").and_then(|n| n.as_i64()))
                    .sum();
                v.insert("jumlah".into(), json!(total_qty));
                v.insert("total_harga".into(), json!(total));
                v.insert("total".into(), json!(total));
                Value::Object(v)
            })
        })
        .collect();
    let pages = if total_nota == 0 {
        0
    } else {
        (total_nota + per - 1) / per
    };

    Ok(json!({
        "status": "success",
        "tanggal": tanggal.unwrap_or_else(|| "Semua Tanggal".into()),
        "page": page,
        "pages": pages,
        "total": total_nota,
        "has_next": page < pages,
        "has_prev": page > 1,
        "total_pendapatan": total_pendapatan,
        "total_pendapatan_menu": total_pendapatan,
        "breakdown_metode": Value::Object(breakdown_map),
        "data": data,
    }))
}
