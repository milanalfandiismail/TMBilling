//! Katalog game/aplikasi: `/api/v1/kasir/game`.

mod browse;
mod common;
mod crud;
mod kategori;
mod lifecycle;

pub use browse::browse_path;
pub use crud::{create, list, update};
pub use kategori::{kategori_create, kategori_hapus, kategori_list};
pub use lifecycle::{archive, hapus, restore};
