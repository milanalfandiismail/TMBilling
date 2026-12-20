//! Terapkan paket pembaruan (ZIP) lalu jalankan ulang server.
//!
//! Tukar berkas dijalankan dari salinan biner di `%TEMP%` agar biner yang sedang
//! dieksekusi tidak ikut tertimpa.

#[path = "update/apply.rs"]
mod apply;
#[path = "update/ekstrak.rs"]
mod ekstrak;
#[path = "update/tukar.rs"]
mod tukar;
#[path = "update/tukar_identik.rs"]
mod tukar_identik;
#[path = "update/lhm.rs"]
mod lhm;

#[cfg(test)]
#[path = "update/tests.rs"]
mod tests;
#[cfg(test)]
#[path = "update/lhm_tests.rs"]
mod lhm_tests;
#[cfg(all(test, target_os = "windows"))]
#[path = "update/lhm_tests_runtime.rs"]
mod lhm_tests_runtime;

pub use self::apply::{apply, apply_dan_restart, coords, spawn_apply};
pub(crate) use self::lhm::hentikan_lhm;
