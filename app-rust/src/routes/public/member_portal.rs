//! Portal member publik: login/logout/status/profil (cookie `tm_member`).

mod filters;
mod history;
mod history_sesi;
mod history_tx;
mod login;
mod profile;
mod token;

pub use filters::{member_tx_filter_clause, member_tx_jenis_display};
pub use history::{history, HistoryQuery};
pub use login::{login, logout, status};
pub use profile::profile_update;
pub(crate) use token::sesi;

#[cfg(test)]
mod tests {
    use super::*;
    use crate::utils::time::format_db_str;

    #[test]
    fn format_waktu_sesi_dd_mm_yyyy_hh_mm() {
        let out = format_db_str(
            "2026-11-25 10:30:45.123456",
            "Asia/Makassar",
            "%d-%m-%Y %H:%M %Z",
        );
        assert_eq!(out, "25-11-2026 18:30 WITA");

        let out_wib = format_db_str(
            "2026-11-25 10:30:45.123456",
            "Asia/Jakarta",
            "%d-%m-%Y %H:%M %Z",
        );
        assert_eq!(out_wib, "25-11-2026 17:30 WIB");

        let out_wit = format_db_str(
            "2026-11-25 10:30:45.123456",
            "Asia/Jayapura",
            "%d-%m-%Y %H:%M %Z",
        );
        assert_eq!(out_wit, "25-11-2026 19:30 WIT");
    }

    #[test]
    fn label_transaksi_hanya_dua_kategori() {
        assert_eq!(
            member_tx_jenis_display("beli_paket_member"),
            "Beli Paket - Tambah Waktu"
        );
        assert_eq!(
            member_tx_jenis_display("tambah_waktu_sesi"),
            "Beli Paket - Tambah Waktu"
        );
        assert_eq!(member_tx_jenis_display("refund_paket"), "Refund");
        assert_eq!(member_tx_jenis_display("blackout_refund"), "Refund");
    }

    #[test]
    fn filter_sql_mengecualikan_aktivitas_non_transaksi() {
        let all_sql = member_tx_filter_clause("all");
        assert!(!all_sql.contains("tutup_sesi"));
        assert!(!all_sql.contains("pindah_pc"));
        assert!(member_tx_filter_clause("beli_tambah_waktu").contains("tambah_waktu_sesi"));
        assert!(member_tx_filter_clause("refund").contains("refund_paket"));
    }
}
