//! Business logic katalog F&B: CRUD menu, restock, arsip, checkout, log stok.

use crate::models::menu::MenuItem;
use crate::models::user::User;
use crate::repositories::menu as repo;
use crate::repositories::user as user_repo;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::{http::Upload, logger, time, validators};
use chrono::NaiveDate;
use serde_json::{json, Value};

const GAMBAR_PREFIX: &str = "/static/uploads/menu/";
const EXT_GAMBAR: [&str; 5] = ["png", "jpg", "jpeg", "gif", "webp"];
const MAX_PIKSEL: u64 = 40_000_000;
const METODE_DEFAULT: [&str; 5] = ["Tunai", "QRIS", "Transfer", "Transfer Bank", "Deposit"];

use super::{menu_aktif, tz_name};

pub async fn metode_pembayaran(st: &AppState, raw: Option<&str>) -> Result<String, String> {
    let raw = raw
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Tunai");
    let mut pilihan: Vec<String> = METODE_DEFAULT.iter().map(|s| s.to_string()).collect();
    if let Some(conf) = settings_service::get(st, "payment_methods").await {
        for item in conf.split(',').map(str::trim).filter(|s| !s.is_empty()) {
            if !pilihan
                .iter()
                .any(|p| p.to_lowercase() == item.to_lowercase())
            {
                pilihan.push(item.to_string());
            }
        }
    }
    pilihan
        .iter()
        .find(|p| p.to_lowercase() == raw.to_lowercase())
        .cloned()
        .ok_or_else(|| {
            format!(
                "Metode pembayaran tidak valid. Pilihan yang tersedia: {}",
                pilihan.join(", ")
            )
        })
}

fn rupiah(n: i64) -> String {
    let s = n.abs().to_string();
    let mut out = String::new();
    for (i, ch) in s.chars().enumerate() {
        if i > 0 && (s.len() - i).is_multiple_of(3) {
            out.push('.');
        }
        out.push(ch);
    }
    if n < 0 {
        format!("-{out}")
    } else {
        out
    }
}

pub async fn generate_nota_menu(st: &AppState) -> Result<String, String> {
    let tz = tz_name(st).await;
    let date_str = time::today_local(&tz).format("%Y%m%d").to_string();
    let seq = repo::max_nota_seq(&st.pool, &date_str)
        .await
        .map_err(|e| e.to_string())?
        + 1;
    Ok(format!(
        "TMM-{date_str}-{:03}-{:06x}",
        seq,
        rand::random::<u32>() & 0xFF_FFFF
    ))
}

pub async fn checkout(st: &AppState, data: &Value, kasir: &User) -> Result<Vec<Value>, String> {
    let items = data
        .get("cart_items")
        .and_then(Value::as_array)
        .cloned()
        .filter(|v| !v.is_empty())
        .ok_or_else(|| "Daftar belanjaan kosong atau tidak valid".to_string())?;

    let base_username = kasir
        .username
        .split(" (")
        .next()
        .unwrap_or("")
        .trim()
        .to_string();
    let kasir_row = user_repo::get_by_username(&st.pool, &base_username)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Kasir tidak valid".to_string())?;

    let no_nota = generate_nota_menu(st).await?;
    let tz = tz_name(st).await;
    let tanggal = time::db_str(time::now_db());

    struct Baris {
        menu: MenuItem,
        jumlah: i64,
        subtotal: i64,
    }
    let mut baris: Vec<Baris> = Vec::new();
    let mut total_tagihan: i64 = 0;
    for item in &items {
        let menu_id = item.get("menu_id").and_then(Value::as_i64).unwrap_or(0);
        let jumlah = validators::int_range(
            item.get("jumlah").unwrap_or(&Value::Number(0.into())),
            1,
            1000,
            "Kuantitas pesanan",
        )?;
        let menu = repo::get_by_id(&st.pool, menu_id)
            .await
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Menu dengan ID {menu_id} tidak ditemukan"))?;
        if menu.stok >= 0 && menu.stok < jumlah {
            return Err(format!(
                "Stok '{}' tidak mencukupi (Tersedia: {}, Diminta: {jumlah})",
                menu.nama, menu.stok
            ));
        }
        let subtotal = menu.harga * jumlah;
        total_tagihan += subtotal;
        baris.push(Baris {
            menu,
            jumlah,
            subtotal,
        });
    }

    let metode =
        metode_pembayaran(st, data.get("metode_pembayaran").and_then(Value::as_str)).await?;
    let tunai = validators::int_range(
        data.get("tunai").unwrap_or(&Value::Number(0.into())),
        0,
        1_000_000_000,
        "Uang tunai",
    )?;
    let mut kembalian = 0i64;
    if metode == "Tunai" {
        if tunai < total_tagihan {
            return Err(format!(
                "Uang tunai (Rp {}) kurang dari total tagihan (Rp {})",
                rupiah(tunai),
                rupiah(total_tagihan)
            ));
        }
        kembalian = tunai - total_tagihan;
    }

    // Klaim idempotensi setelah validasi: request yang ditolak tidak membakar kunci retry.
    let kunci = data.get("client_request_id").and_then(Value::as_str);
    let guard = crate::utils::idempotency::IdempotencyGuard::acquire(kunci)?;

    let pc_kode = data
        .get("pc_kode")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let _guard = st.write().await;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let mut baris_trx = Vec::new();
    for b in &baris {
        if b.menu.stok >= 0
            && !repo::decrement_stok_if_available_tx(tx.as_mut(), b.menu.id, b.jumlah)
                .await
                .map_err(|e| e.to_string())?
        {
            return Err(format!("Stok '{}' tidak mencukupi", b.menu.nama));
        }
        let trx_id = repo::insert_transaksi_tx(
            tx.as_mut(),
            &repo::TransaksiBaru {
                no_nota: &no_nota,
                menu_id: b.menu.id,
                jumlah: b.jumlah,
                total_harga: b.subtotal,
                pc_kode,
                kasir_id: kasir_row.id,
                tunai: if tunai > 0 { Some(tunai) } else { None },
                kembalian: if tunai > 0 { Some(kembalian) } else { None },
                metode_pembayaran: &metode,
                operator: &kasir.username,
                tanggal: &tanggal,
            },
        )
        .await
        .map_err(|e| e.to_string())?;
        baris_trx.push((b, trx_id));
    }
    tx.commit().await.map_err(|e| e.to_string())?;
    guard.commit();

    let mut hasil = Vec::new();
    for (b, trx_id) in baris_trx {
        let trx = repo::get_transaksi(&st.pool, trx_id)
            .await
            .map_err(|e| e.to_string())?
            .expect("baris transaksi baru selalu ada");
        logger::audit_json(
            &kasir.username,
            "TRANSAKSI_MENU",
            &format!(
                "Penjualan {} x{} (Total: Rp{}) sukses via {no_nota}",
                b.menu.nama,
                b.jumlah,
                rupiah(b.subtotal)
            ),
            None,
            "",
            "",
            json!({
                "no_nota": no_nota,
                "nama_menu": b.menu.nama,
                "jumlah_qty": b.jumlah,
                "total_harga": b.subtotal,
                "pc_kode": pc_kode,
                "metode_pembayaran": metode,
                "tunai": if tunai > 0 { Some(tunai) } else { None },
                "kembalian": if tunai > 0 { Some(kembalian) } else { None },
            }),
        );
        hasil.push(trx.to_json(&tz));
    }
    Ok(hasil)
}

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

