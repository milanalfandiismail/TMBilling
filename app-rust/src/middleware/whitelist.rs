//! Guard IP whitelist untuk `/kasir/` dan `/api/v1/kasir/`.
//!
//! Urutan sama seperti versi Python: token bypass header `X-Whitelist-Token` → pengecualian auth →
//! whitelist mati → admin/sesi token → cek IP → blokir. `CF-Connecting-IP` hanya
//! dipercaya bila peer TCP adalah loopback.

mod guard;
mod helpers;
#[cfg(test)]
mod tests;

pub use guard::guard;
pub use helpers::client_ip;
