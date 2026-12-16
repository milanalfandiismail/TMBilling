//! Migrasi skema setara Alembic Python.
//!
//! Rantai 26 revisi Alembic tidak bisa diputar dari database kosong (revisi 1
//! hanya `ALTER TABLE hardware_monitor`, banyak tabel lahir lewat
//! `db.create_all()`), jadi port ini mengikuti perilaku produksi Python:
//! database kosong dibangun dari skema head kanonik, database lama hanya
//! ditambah tabel/kolom/index yang belum ada lalu di-stamp ke head.
//! Tidak ada tabel atau kolom yang dihapus.

mod ensure;
mod introspect;
mod schema;
mod script;
mod snapshot;
mod stamp;

use anyhow::Result;
use std::path::PathBuf;

pub use ensure::ensure_schema;

pub const HEAD_REVISION: &str = "a2b3c4d5e6f7";
const HEAD_SQL: &str = include_str!("../../migrations/0001_schema_head.sql");
const HEAD_JSON: &str = include_str!("../../migrations/0001_schema.json");

/// Ringkasan pekerjaan migrasi yang dilakukan sekali jalan saat startup.
#[derive(Debug, Default)]
pub struct Report {
    pub fresh: bool,
    pub created_tables: usize,
    pub added_columns: usize,
    pub created_indexes: usize,
    pub snapshot: Option<PathBuf>,
}

impl Report {
    pub fn changed(&self) -> bool {
        self.fresh || self.created_tables + self.added_columns + self.created_indexes > 0
    }
}

/// Daftar tabel head (nama + kolom) untuk audit/test paritas.
pub struct HeadSpec {
    pub tables: Vec<(String, Vec<String>)>,
    pub indexes: Vec<String>,
}

pub fn head_spec() -> Result<HeadSpec> {
    let head = schema::parse_head()?;
    Ok(HeadSpec {
        tables: head
            .tables
            .into_iter()
            .map(|t| (t.name, t.columns.into_iter().map(|c| c.name).collect()))
            .collect(),
        indexes: head.indexes.into_iter().map(|i| i.name).collect(),
    })
}
