//! Business logic katalog F&B: CRUD menu, restock, arsip, checkout, log stok.

use crate::models::menu::MenuItem;
use crate::repositories::menu as repo;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::{http::Upload, logger, time, validators};
use serde_json::{json, Value};

const GAMBAR_PREFIX: &str = "/static/uploads/menu/";
const EXT_GAMBAR: [&str; 5] = ["png", "jpg", "jpeg", "gif", "webp"];
const MAX_PIKSEL: u64 = 40_000_000;

pub async fn tz_name(st: &AppState) -> String {
    settings_service::get_or(st, "timezone", time::DEFAULT_TZ).await
}

fn kosong_ke_none(raw: Option<&Value>) -> Option<String> {
    match raw {
        Some(Value::String(s)) => {
            let s = s.trim().to_string();
            if s.is_empty() {
                None
            } else {
                Some(s)
            }
        }
        Some(Value::Null) | None => None,
        Some(other) => Some(other.to_string()),
    }
}

fn validasi_gambar_path(raw: Option<&Value>) -> Result<Option<String>, String> {
    let Some(nilai) = kosong_ke_none(raw) else {
        return Ok(None);
    };
    if !nilai.starts_with(GAMBAR_PREFIX) {
        return Err("Path gambar menu tidak valid".into());
    }
    Ok(Some(nilai))
}

fn nama_berkas_aman(raw: &str) -> String {
    let base = raw.replace('\\', "/");
    let base = base.rsplit('/').next().unwrap_or("");
    base.chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_') {
                c
            } else {
                '_'
            }
        })
        .collect()
}

/// Validasi isi gambar (pengganti `PIL.Image.verify`) lalu simpan ke `static/uploads/menu`.
async fn simpan_gambar(st: &AppState, upload: &Upload) -> Result<String, String> {
    let nama = nama_berkas_aman(&upload.filename);
    let ext = nama.rsplit('.').next().unwrap_or("").to_lowercase();
    if !nama.contains('.') || !EXT_GAMBAR.contains(&ext.as_str()) {
        return Err(format!(
            "Format berkas '{}' tidak diizinkan. Gunakan: png, jpg, jpeg, gif, webp",
            upload.filename
        ));
    }
    // Dekode tetap penuh (Pillow hanya verify), tetapi di luar runtime async.
    let cek = upload.bytes.clone();
    tokio::task::spawn_blocking(move || {
        let gambar = image::load_from_memory(&cek).map_err(|_| "File gambar tidak valid")?;
        if u64::from(gambar.width()) * u64::from(gambar.height()) > MAX_PIKSEL {
            return Err("Gambar terlalu besar (maksimum 40 megapiksel)".to_string());
        }
        Ok::<(), String>(())
    })
    .await
    .map_err(|e| e.to_string())??;
    let folder = st.cfg.root.join("app/static/uploads/menu");
    tokio::fs::create_dir_all(&folder).await.map_err(|e| e.to_string())?;
    let unik = format!(
        "{}_{:08x}.{}",
        nama.rsplit_once('.').map(|(b, _)| b).unwrap_or(&nama),
        rand::random::<u32>(),
        ext
    );
    tokio::fs::write(folder.join(&unik), &upload.bytes).await.map_err(|e| e.to_string())?;
    Ok(format!("{GAMBAR_PREFIX}{unik}"))
}

async fn hapus_gambar(st: &AppState, path: &str) {
    let nama = nama_berkas_aman(path);
    let _ = tokio::fs::remove_file(st.cfg.root.join("app/static/uploads/menu").join(nama)).await;
}

async fn menu_aktif(st: &AppState, id: i64) -> Result<MenuItem, String> {
    repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())
}

pub async fn get_all(st: &AppState) -> Result<Vec<MenuItem>, String> {
    repo::get_all(&st.pool).await.map_err(|e| e.to_string())
}

pub async fn get_archived(st: &AppState) -> Result<Vec<Value>, String> {
    let rows = repo::get_archived(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    let counts = repo::count_transaksi_grouped(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(rows
        .into_iter()
        .map(|m| {
            let mut v = m.to_json();
            v["transaksi_count"] = json!(counts.get(&m.id).copied().unwrap_or(0));
            v
        })
        .collect())
}

pub async fn create(
    st: &AppState,
    data: &Value,
    upload: Option<&Upload>,
    operator: &str,
) -> Result<MenuItem, String> {
    let gambar_path = match upload {
        Some(u) => Some(simpan_gambar(st, u).await?),
        None => validasi_gambar_path(data.get("gambar_path"))?,
    };
    let nama = validators::text(
        data.get("nama").and_then(Value::as_str).unwrap_or(""),
        2,
        100,
        "Nama menu",
        true,
    )?;
    let harga = validators::int_range(
        data.get("harga").unwrap_or(&Value::Number(0.into())),
        0,
        1_000_000_000,
        "Harga menu",
    )?;
    let stok = validators::int_range(
        data.get("stok").unwrap_or(&Value::Number(0.into())),
        -1,
        1_000_000,
        "Stok menu",
    )?;

    if repo::find_by_nama(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err(format!("Menu dengan nama '{nama}' sudah terdaftar"));
    }

    let _guard = st.write().await;
    let arsip = repo::find_by_nama_any(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?;
    if let Some(menu) = arsip.filter(|m| !m.is_active) {
        let path = gambar_path.or(menu.gambar_path.clone());
        repo::update(&st.pool, menu.id, &nama, harga, stok, path.as_deref(), true)
            .await
            .map_err(|e| e.to_string())?;
        logger::audit_json(
            operator,
            "RESTORE_MENU",
            &format!("Menu '{nama}' direstore dari arsip dengan data baru"),
            None,
            "",
            "",
            json!({"nama": nama, "harga": harga, "stok": stok}),
        );
        return menu_aktif(st, menu.id).await;
    }

    let id = repo::insert(&st.pool, &nama, harga, stok, gambar_path.as_deref())
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "TAMBAH_MENU",
        &format!("Menu '{nama}' berhasil ditambahkan ke katalog"),
        None,
        "",
        "",
        json!({"nama": nama, "harga": harga, "stok": stok}),
    );
    menu_aktif(st, id).await
}

pub async fn update(
    st: &AppState,
    id: i64,
    data: &Value,
    upload: Option<&Upload>,
    operator: &str,
) -> Result<MenuItem, String> {
    let menu = menu_aktif(st, id).await?;
    let mut nama = menu.nama.clone();
    if let Some(raw) = data.get("nama").and_then(Value::as_str) {
        let cleaned = raw.trim();
        if !cleaned.is_empty() && cleaned != menu.nama {
            let baru = validators::text(cleaned, 2, 100, "Nama menu", true)?;
            if repo::find_by_nama(&st.pool, &baru)
                .await
                .map_err(|e| e.to_string())?
                .is_some()
            {
                return Err(format!("Menu dengan nama '{baru}' sudah terdaftar"));
            }
            if let Some(bentrok) = repo::find_by_nama_any(&st.pool, &baru)
                .await
                .map_err(|e| e.to_string())?
            {
                if bentrok.id != menu.id {
                    return Err(format!(
                        "Menu dengan nama '{baru}' sudah terdaftar (di arsip)"
                    ));
                }
            }
            nama = baru;
        }
    }

    let harga = match data.get("harga") {
        Some(v) => validators::int_range(v, 0, 1_000_000_000, "Harga menu")?,
        None => menu.harga,
    };
    let stok = match data.get("stok") {
        Some(v) => validators::int_range(v, -1, 1_000_000, "Stok menu")?,
        None => menu.stok,
    };

    let hapus = data
        .get("hapus_gambar")
        .map(|v| v.as_bool().unwrap_or_else(|| v.as_str() == Some("true")))
        .unwrap_or(false);

    let mut gambar_path = menu.gambar_path.clone();
    if let Some(u) = upload {
        let baru = simpan_gambar(st, u).await?;
        if let Some(lama) = gambar_path.as_deref() {
            hapus_gambar(st, lama).await;
        }
        gambar_path = Some(baru);
    } else if hapus {
        if let Some(lama) = gambar_path.as_deref() {
            hapus_gambar(st, lama).await;
        }
        gambar_path = None;
    } else if data.get("gambar_path").is_some() {
        let baru = validasi_gambar_path(data.get("gambar_path"))?;
        if gambar_path != baru {
            if let Some(lama) = gambar_path.as_deref() {
                hapus_gambar(st, lama).await;
            }
        }
        gambar_path = baru;
    }

    let _guard = st.write().await;
    repo::update(
        &st.pool,
        menu.id,
        &nama,
        harga,
        stok,
        gambar_path.as_deref(),
        true,
    )
    .await
    .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "EDIT_MENU",
        &format!("Menu '{nama}' berhasil diupdate"),
        None,
        "",
        "",
        json!({"nama": nama, "harga": harga, "stok": stok}),
    );
    menu_aktif(st, id).await
}

pub async fn tambah_stok(
    st: &AppState,
    id: i64,
    jumlah_raw: Option<&Value>,
    catatan: Option<&str>,
    operator: &str,
) -> Result<MenuItem, String> {
    let menu = repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan atau tidak aktif".to_string())?;
    let jumlah = match jumlah_raw.filter(|v| !v.is_null()) {
        Some(v) => validators::int_range(v, 1, 1_000_000, "Jumlah penambahan stok")?,
        None => return Err("Jumlah penambahan stok harus diisi".into()),
    };
    if menu.stok < 0 {
        return Err(format!(
            "Menu '{}' berstatus stok Unlimited (tidak terbatas)",
            menu.nama
        ));
    }
    let stok_baru = menu.stok + jumlah;
    if stok_baru > 1_000_000 {
        return Err("Akumulasi total stok tidak boleh melebihi 1.000.000 unit".into());
    }
    let catatan_clean = catatan
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    let _guard = st.write().await;
    repo::set_stok(&st.pool, menu.id, stok_baru)
        .await
        .map_err(|e| e.to_string())?;
    repo::insert_stock_log(
        &st.pool,
        &repo::StockLogBaru {
            menu_id: menu.id,
            menu_nama: &menu.nama,
            jumlah_masuk: jumlah,
            stok_sebelum: menu.stok,
            stok_sesudah: stok_baru,
            operator,
            catatan: catatan_clean.as_deref(),
            created_at: &time::db_str(time::now_db()),
        },
    )
    .await
    .map_err(|e| e.to_string())?;
    st.stock_facets.invalidate();

    let mut pesan = format!(
        "Penambahan stok '{}' sebanyak +{jumlah} unit (Stok: {} -> {stok_baru})",
        menu.nama, menu.stok
    );
    if let Some(c) = catatan_clean.as_deref() {
        pesan.push_str(&format!(" | Catatan: {c}"));
    }
    logger::audit_json(
        operator,
        "RESTOCK_MENU",
        &pesan,
        None,
        "",
        "",
        json!({
            "menu_id": menu.id,
            "nama": menu.nama,
            "jumlah_tambah": jumlah,
            "stok_lama": menu.stok,
            "stok_baru": stok_baru,
            "catatan": catatan_clean.clone().unwrap_or_else(|| "-".into()),
        }),
    );
    menu_aktif(st, id).await
}

pub async fn archive(st: &AppState, id: i64, operator: &str) -> Result<String, String> {
    let menu = repo::get_by_id_any(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())?;
    if !menu.is_active {
        return Err("Menu sudah diarsipkan sebelumnya".into());
    }
    let transaksi_count = repo::count_transaksi(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    let _guard = st.write().await;
    repo::set_active(&st.pool, id, false)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "ARSIP_MENU",
        &format!("Menu '{}' diarsipkan ke daftar arsip menu", menu.nama),
        None,
        "",
        "",
        json!({"nama": menu.nama, "transaksi_historis": transaksi_count}),
    );
    Ok(menu.nama)
}

pub async fn restore(st: &AppState, id: i64, operator: &str) -> Result<MenuItem, String> {
    let menu = repo::get_by_id_any(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())?;
    if menu.is_active {
        return Ok(menu);
    }
    if let Some(dup) = repo::find_by_nama(&st.pool, &menu.nama)
        .await
        .map_err(|e| e.to_string())?
    {
        if dup.id != menu.id {
            return Err(format!(
                "Menu aktif dengan nama '{}' sudah ada di katalog",
                menu.nama
            ));
        }
    }
    let _guard = st.write().await;
    repo::set_active(&st.pool, id, true)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "RESTORE_MENU",
        &format!(
            "Menu '{}' berhasil dipulihkan dari arsip ke katalog aktif",
            menu.nama
        ),
        None,
        "",
        "",
        json!({"nama": menu.nama, "harga": menu.harga, "stok": menu.stok}),
    );
    menu_aktif(st, id).await
}

/// Hapus permanen menu **beserta** seluruh transaksi F&B terkait.
pub async fn hard_delete(st: &AppState, id: i64, operator: &str) -> Result<(String, i64), String> {
    let menu = repo::get_by_id_any(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Menu tidak ditemukan".to_string())?;
    let transaksi_count = repo::count_transaksi(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    let _guard = st.write().await;
    if transaksi_count > 0 {
        repo::set_active(&st.pool, id, false)
            .await
            .map_err(|e| e.to_string())?;
        logger::audit_json(
            operator,
            "ARSIP_MENU",
            &format!(
                "Menu '{}' diarsipkan; {transaksi_count} transaksi historis dipertahankan",
                menu.nama
            ),
            None,
            "",
            "",
            json!({"nama": menu.nama, "transaksi_dipertahankan": transaksi_count}),
        );
        return Ok((menu.nama, 0));
    }
    repo::delete(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?;
    if let Some(path) = menu.gambar_path.as_deref() {
        hapus_gambar(st, path).await;
    }
    logger::audit_json(
        operator,
        "HAPUS_MENU_PERMANEN",
        &format!("Menu '{}' dihapus permanen", menu.nama),
        None,
        "",
        "",
        json!({"nama": menu.nama, "transaksi_dihapus": 0}),
    );
    Ok((menu.nama, 0))
}

/// Metode pembayaran sah = default sistem + konfigurasi `payment_methods`.
#[path = "menu_checkout.rs"]
mod menu_checkout;
pub use menu_checkout::{checkout, generate_nota_menu, log_dates, metode_pembayaran, stock_logs};
