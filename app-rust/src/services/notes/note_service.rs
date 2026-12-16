//! Layanan catatan serah terima (berkas .txt di `instance/notes`).

mod path;
mod pinned;
mod read;
mod write;

pub use path::{notes_dir, sanitize, validate_path};
pub use read::{get, list, toggle_pin};
pub use write::{create, delete, duplicate, save};

pub struct NoteError {
    pub status: u16,
    pub message: String,
}

impl NoteError {
    fn baru(status: u16, message: impl Into<String>) -> Self {
        Self {
            status,
            message: message.into(),
        }
    }
}

fn tidak_ada(nama: &str) -> NoteError {
    NoteError::baru(404, format!("Catatan '{nama}' tidak ditemukan"))
}
