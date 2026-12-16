//! Pembuatan menu baru dan restore arsip otomatis.

use crate::models::menu::MenuItem;
use crate::repositories::menu as repo;
use crate::state::AppState;
use crate::utils::{http::Upload, logger, validators};
use serde_json::{json, Value};

use super::gambar::{simpan_gambar, validasi_gambar_path};
use super::helper::menu_aktif;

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
