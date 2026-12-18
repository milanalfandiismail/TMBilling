//! Rute client agent: `/api/v1/public/client` (API key wajib di header `X-Client-Key`).
//!
//! Dipecah menjadi submodul; facade ini mempertahankan API publik lama.

mod afk;
mod auth;
mod helper;
mod login;
mod sesi;
mod update;
mod vnc;
mod warnet;

pub use afk::{afk_lock, afk_unlock};
pub(crate) use auth::{kunci_sama, peer_ip};
pub use login::{admin_login, emergency_login};
pub use sesi::{identify, selesai, status};
pub use update::update_exe;
pub use vnc::{fast_poll, vnc_ready, vnc_stopped};
pub use warnet::warnet;
