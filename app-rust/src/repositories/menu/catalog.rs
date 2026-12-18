//! Katalog menu_item: baca, tambah, ubah, hapus.

use crate::models::menu::MenuItem;
use sqlx::SqlitePool;

const KOLOM: &str = "id, nama, harga, stok, gambar_path, is_active";

pub async fn get_all(pool: &SqlitePool) -> Result<Vec<MenuItem>, sqlx::Error> {
    sqlx::query_as::<_, MenuItem>(&format!(
        "SELECT {KOLOM} FROM menu_item WHERE is_active = 1 ORDER BY nama ASC"
    ))
    .fetch_all(pool)
    .await
}

pub async fn get_archived(pool: &SqlitePool) -> Result<Vec<MenuItem>, sqlx::Error> {
    sqlx::query_as::<_, MenuItem>(&format!(
        "SELECT {KOLOM} FROM menu_item WHERE is_active = 0 ORDER BY nama ASC"
    ))
    .fetch_all(pool)
    .await
}

/// Menu aktif saja, seperti `MenuRepository.get_by_id` Python.
pub async fn get_by_id(pool: &SqlitePool, id: i64) -> Result<Option<MenuItem>, sqlx::Error> {
    sqlx::query_as::<_, MenuItem>(&format!(
        "SELECT {KOLOM} FROM menu_item WHERE id = ? AND is_active = 1"
    ))
    .bind(id)
    .fetch_optional(pool)
    .await
}

pub async fn get_by_id_any(pool: &SqlitePool, id: i64) -> Result<Option<MenuItem>, sqlx::Error> {
    sqlx::query_as::<_, MenuItem>(&format!("SELECT {KOLOM} FROM menu_item WHERE id = ?"))
        .bind(id)
        .fetch_optional(pool)
        .await
}

pub async fn find_by_nama(pool: &SqlitePool, nama: &str) -> Result<Option<MenuItem>, sqlx::Error> {
    sqlx::query_as::<_, MenuItem>(&format!(
        "SELECT {KOLOM} FROM menu_item WHERE nama = ? AND is_active = 1"
    ))
    .bind(nama)
    .fetch_optional(pool)
    .await
}

/// Nama sama boleh ada dua baris (satu arsip, satu baru) — ambil yang aktif lebih dulu.
pub async fn find_by_nama_any(
    pool: &SqlitePool,
    nama: &str,
) -> Result<Option<MenuItem>, sqlx::Error> {
    sqlx::query_as::<_, MenuItem>(&format!(
        "SELECT {KOLOM} FROM menu_item WHERE nama = ? ORDER BY is_active DESC LIMIT 1"
    ))
    .bind(nama)
    .fetch_optional(pool)
    .await
}

pub async fn insert(
    pool: &SqlitePool,
    nama: &str,
    harga: i64,
    stok: i64,
    gambar_path: Option<&str>,
) -> Result<i64, sqlx::Error> {
    let row: (i64,) = sqlx::query_as(
        "INSERT INTO menu_item (nama, harga, stok, gambar_path, is_active) VALUES (?, ?, ?, ?, 1) RETURNING id",
    )
    .bind(nama)
    .bind(harga)
    .bind(stok)
    .bind(gambar_path)
    .fetch_one(pool)
    .await?;
    Ok(row.0)
}

pub async fn update(
    pool: &SqlitePool,
    id: i64,
    nama: &str,
    harga: i64,
    stok: i64,
    gambar_path: Option<&str>,
    is_active: bool,
) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE menu_item SET nama = ?, harga = ?, stok = ?, gambar_path = ?, is_active = ? WHERE id = ?")
        .bind(nama)
        .bind(harga)
        .bind(stok)
        .bind(gambar_path)
        .bind(is_active)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn set_stok(pool: &SqlitePool, id: i64, stok: i64) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE menu_item SET stok = ? WHERE id = ?")
        .bind(stok)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn set_active(pool: &SqlitePool, id: i64, aktif: bool) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE menu_item SET is_active = ? WHERE id = ?")
        .bind(aktif)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn delete(pool: &SqlitePool, id: i64) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM menu_item WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}
