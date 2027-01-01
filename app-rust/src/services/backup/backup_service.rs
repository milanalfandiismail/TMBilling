//! Backup lokal: snapshot SQLite, zip, restore in-place.

mod archive;
mod manual;
mod providers;
mod restore;
mod types;

pub use self::archive::{dir, inspect_schema, snapshot, unzip_db, zip_db};
pub use self::manual::{
    auto_run, create, create_locked, list, start_manual, status, upload_named, HasilBackup,
};
pub use self::providers::{latest_age_hours, provider_name, reachable};
pub use self::restore::{restore_live, salin_tabel};
pub use self::types::{AutoStatus, ManualStatus, MANUAL_PREFIX, RETRY_BACKOFF_SECS};

#[cfg(test)]
use crate::state::AppState;
#[cfg(test)]
use std::fs;
#[cfg(test)]
use std::path::{Path, PathBuf};

#[cfg(test)]
#[path = "backup_service_tests.rs"]
mod tests;
