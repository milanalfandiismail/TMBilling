//! CRUD staff kasir/admin dengan guard admin-terakhir dan riwayat shift.

mod common;
mod create;
mod lifecycle;
mod update;

pub use common::{get, list};
pub use create::create;
pub use lifecycle::{archive, delete, reset_kuota, restore};
pub use update::update;
