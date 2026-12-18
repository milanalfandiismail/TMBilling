//! Helper bersama layanan maintenance.

pub type Hasil<T> = Result<T, (u16, String)>;

pub(super) fn salah(pesan: impl Into<String>) -> (u16, String) {
    (400, pesan.into())
}

pub(super) fn galat(e: sqlx::Error) -> (u16, String) {
    (500, e.to_string())
}

pub(super) fn pilihan(nilai: &str, opsi: &[&str], field: &str) -> Hasil<String> {
    let atas = nilai.to_uppercase();
    if opsi.contains(&atas.as_str()) {
        Ok(atas)
    } else {
        Err(salah(format!(
            "{field} tidak valid. Pilihan yang tersedia: {}",
            opsi.join(", ")
        )))
    }
}
