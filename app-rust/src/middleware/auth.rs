//! Sesi kasir/admin: cookie bertanda tangan HMAC + ekstraktor `Kasir`.

mod guard;
mod ipwh;
pub(crate) mod session;
mod token;

#[cfg(test)]
mod tests;

pub use guard::{admin_only, shift_required, Kasir};
pub use ipwh::{ip_wh_cookie, ip_wh_valid, IPWH_COOKIE, IPWH_TTL_SECONDS};
pub use session::{
    build_session, clear_session_cookie, decode, encode, extract_session, is_revoked, revoke_user,
    revoke_user_kecuali_baru, session_cookie, SessionData, COOKIE, SESSION_TTL_SECONDS,
};
