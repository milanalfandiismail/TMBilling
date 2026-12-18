//! Tiket perawatan + laporan.

mod common;
mod create;
mod delete;
mod list;
mod report;
mod update_status;

pub use common::Hasil;
pub use create::create;
pub use delete::delete;
pub use list::list;
pub use report::report;
pub use update_status::update_status;
