//! Audit trail JSON per baris ke `logs/warnet.log`, dengan arsip gzip.
//!
//! Skema baris wajib sama dengan versi Python; pembaca log lama bergantung pada nama field.

mod actions;
mod archive;
mod state;
mod write;

pub use actions::ACTION_TO_CATEGORY;
pub use archive::archive;
pub use state::init;
pub use write::{audit, audit_json, rec, resolve_category};
