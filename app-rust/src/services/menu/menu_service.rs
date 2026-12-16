//! Business logic katalog F&B: CRUD menu, restock, arsip, checkout, log stok.

mod arsip;
mod create;
mod gambar;
mod helper;
mod katalog;
mod stok;
mod update;

pub use arsip::{archive, hard_delete, restore};
pub use create::create;
pub use helper::tz_name;
pub use katalog::{get_all, get_archived};
pub use stok::tambah_stok;
pub use update::update;

/// Metode pembayaran sah = default sistem + konfigurasi `payment_methods`.
#[path = "menu_checkout.rs"]
mod menu_checkout;
pub use menu_checkout::{checkout, generate_nota_menu, log_dates, metode_pembayaran, stock_logs};
