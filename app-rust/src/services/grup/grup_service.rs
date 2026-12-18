//! Business logic grup: validasi nama/warna, arsip berantai, hapus berproteksi.

mod arsip;
mod common;
mod crud;
mod hapus;

pub use arsip::{archive, restore};
pub use crud::{create, get_all, update};
pub use hapus::delete;
