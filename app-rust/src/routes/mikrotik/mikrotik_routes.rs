//! Konfigurasi & sinkronisasi MikroTik hotspot.

mod common;
mod config;
mod sync;
mod test_koneksi;

pub use config::{get_config, save_config};
pub use sync::sync_all;
pub use test_koneksi::test;
