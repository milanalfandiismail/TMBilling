//! Transaksi menu (transaksi_menu).

use crate::models::menu::TransaksiMenu;
use sqlx::SqlitePool;

pub struct TransaksiBaru<'a> {
    pub no_nota: &'a str,
    pub menu_id: i64,
    pub jumlah: i64,
    pub total_harga: i64,
    pub pc_kode: Option<&'a str>,
    pub kasir_id: i64,
    pub tunai: Option<i64>,
    pub kembalian: Option<i64>,
    pub metode_pembayaran: &'a str,
    pub operator: &'a str,
    pub tanggal: &'a str,
}

pub async fn insert_transaksi(
    pool: &SqlitePool,
    t: &TransaksiBaru<'_>,
) -> Result<TransaksiMenu, sqlx::Error> {
    let row: (i64,) = sqlx::query_as(
        "INSERT INTO transaksi_menu (no_nota, menu_id, jumlah, total_harga, pc_kode, tanggal, kasir_id, tunai, kembalian, metode_pembayaran, operator) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
    )
    .bind(t.no_nota)
    .bind(t.menu_id)
    .bind(t.jumlah)
    .bind(t.total_harga)
    .bind(t.pc_kode)
    .bind(t.tanggal)
    .bind(t.kasir_id)
    .bind(t.tunai)
    .bind(t.kembalian)
    .bind(t.metode_pembayaran)
    .bind(t.operator)
    .fetch_one(pool)
    .await?;
    get_transaksi(pool, row.0)
        .await
        .map(|t| t.expect("baris yang baru dibuat selalu ada"))
}

pub async fn insert_transaksi_tx(
    conn: &mut sqlx::SqliteConnection,
    t: &TransaksiBaru<'_>,
) -> Result<i64, sqlx::Error> {
    let row: (i64,) = sqlx::query_as(
        "INSERT INTO transaksi_menu (no_nota, menu_id, jumlah, total_harga, pc_kode, tanggal, kasir_id, tunai, kembalian, metode_pembayaran, operator) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
    )
    .bind(t.no_nota)
    .bind(t.menu_id)
    .bind(t.jumlah)
    .bind(t.total_harga)
    .bind(t.pc_kode)
    .bind(t.tanggal)
    .bind(t.kasir_id)
    .bind(t.tunai)
    .bind(t.kembalian)
    .bind(t.metode_pembayaran)
    .bind(t.operator)
    .fetch_one(conn)
    .await?;
    Ok(row.0)
}

pub async fn get_transaksi(
    pool: &SqlitePool,
    id: i64,
) -> Result<Option<TransaksiMenu>, sqlx::Error> {
    sqlx::query_as::<_, TransaksiMenu>(
        "SELECT t.id, t.no_nota, t.menu_id, t.jumlah, t.total_harga, t.pc_kode, t.tanggal, t.kasir_id, \
                t.tunai, t.kembalian, t.metode_pembayaran, t.operator, \
                m.nama AS menu_nama, m.harga AS menu_harga, u.nama_lengkap AS kasir_nama, u.username AS kasir_username \
         FROM transaksi_menu t LEFT JOIN menu_item m ON m.id = t.menu_id LEFT JOIN user u ON u.id = t.kasir_id \
         WHERE t.id = ?",
    )
    .bind(id)
    .fetch_optional(pool)
    .await
}
