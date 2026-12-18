//! Penambahan stok menu dan log stok.

use crate::models::menu::MenuItem;
use crate::repositories::menu as repo;
use crate::state::AppState;
use crate::utils::{logger, time, validators};
use serde_json::{json, Value};

use super::helper::menu_aktif;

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
