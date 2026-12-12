//! Potongan SQL yang dipakai lintas repository/route.
//!
//! Rumus menit terpakai historis ditaruh di satu konstanta supaya
//! `pages.rs` dan `member_portal.rs` tidak menulis ulang formula yang bisa
//! menyimpang. Versi Rust-nya ada di `services::sesi::sisa`.

/// Menit terpakai sampai `selesai_pada` (atau `now` bila sesi masih berjalan).
/// Alias tabel wajib `s` (tabel `sesi`).
pub const MENIT_TERPAKAI_SQL: &str = "MAX(0, CAST((julianday(COALESCE(s.selesai_pada, datetime('now'))) \
     - julianday(COALESCE(s.waktu_mulai_sesi, s.mulai_pada))) * 1440 AS INTEGER) - COALESCE(s.menit_pause_total, 0))";
