//! Rute katalog F&B: `/api/v1/kasir/menu`.

mod checkout;
mod common;
mod logs;
mod read;
mod stock;
mod write;

pub use checkout::checkout;
pub use logs::{stock_log_dates, stock_logs};
pub use read::{archived, list};
pub use stock::tambah_stok;
pub use write::{create, hapus, permanent, restore, update};
