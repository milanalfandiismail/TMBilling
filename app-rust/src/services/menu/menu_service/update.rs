//! Update data menu.

use crate::models::menu::MenuItem;
use crate::repositories::menu as repo;
use crate::state::AppState;
use crate::utils::{http::Upload, logger, validators};
use serde_json::{json, Value};

use super::gambar::{hapus_gambar, simpan_gambar, validasi_gambar_path};
use super::helper::menu_aktif;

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
