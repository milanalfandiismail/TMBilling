//! CRUD PC + batch, posisi denah, reset admin, Wake-on-LAN.

mod common;
mod crud;
mod layout;
mod lifecycle;
mod wol;

pub use crud::{create, get_one, hapus, list, update};
pub use layout::{batch, position};
pub use lifecycle::{archive, reset_admin, restore};
pub use wol::wol;
