//! Layanan client agent: identifikasi, polling status, AFK, admin/emergency login.

mod auth;
mod identity;
mod payloads;
mod session;
mod status;

pub const HEARTBEAT_PERSIST_SECONDS: i64 = 30;
/// Jendela toleransi untuk poll `role=client` yang terkirim sebelum login admin.
pub const ADMIN_GRACE_SECONDS: i64 = 15;

pub use self::auth::{admin_login, emergency_login};
pub use self::identity::identify;
pub use self::payloads::warnet_config;
pub use self::session::{afk_lock, afk_unlock, selesai};
pub use self::status::status;
