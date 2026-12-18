//! Validasi masukan user, setara `app/utils/validators.py` (pesan identik).

mod basic;
mod contact;
mod opt;

pub use basic::{int_range, password, text, username};
pub use contact::{email, ip_address, mac_address, phone, username_lower};
pub use opt::{int_opt, text_opt};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pesan_rentang_memakai_titik_seperti_python() {
        let err = int_range(
            &serde_json::json!(999999),
            0,
            720 * 60,
            "Kuota main bulanan (menit)",
        )
        .unwrap_err();
        assert_eq!(
            err,
            "Kuota main bulanan (menit) harus antara 0 sampai 43.200"
        );
    }

    #[test]
    fn string_dari_form_diterima() {
        assert_eq!(
            int_range(&serde_json::json!("90"), 0, 100, "x").unwrap(),
            90
        );
        assert!(int_range(&serde_json::json!("abc"), 0, 100, "x").is_err());
    }
}
