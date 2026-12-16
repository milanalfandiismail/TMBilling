//! Unggah backup ke provider cloud aktif (Discord/WebDAV/Google Drive/NAS).
//! Urutan, nama, dan batas 24 MB mengikuti Python `app/services/backup/providers.py`.

mod common;
mod target;
mod tester;
mod uploader;

pub use tester::test;
pub use uploader::upload;
