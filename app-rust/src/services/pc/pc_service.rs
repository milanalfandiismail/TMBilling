//! Business logic PC: CRUD, arsip, batch IP range, Wake-on-LAN.

mod batch;
mod create;
mod lifecycle;
mod query;
mod update;
mod validation;
mod wol;

pub use self::batch::create_batch;
pub use self::create::create;
pub use self::lifecycle::{archive, delete, reset_admin_mode, restore};
pub use self::query::{get_all, get_by_id, json_pc, screenshot_time, screenshot_time_tz};
pub use self::update::{update, update_position};
pub use self::wol::{send_magic_packet, send_magic_packet_with_ip};
