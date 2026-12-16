//! Layanan shift kasir: buka, ringkasan, tutup buta, force-close, riwayat, struk.

use serde_json::Value;

use self::ringkasan::hitung;
use crate::repositories::shift as repo;
use crate::state::AppState;
use crate::utils::time::{db_str, now_db};

mod metode;
mod paksa;
mod ringkasan;
mod riwayat;
mod sesi;
mod struk;

pub use self::paksa::force_close;
pub use self::riwayat::{history, kasir_list};
pub use self::sesi::{active, end, start};
pub use self::struk::{receipt_text, ribuan};

pub async fn summary(st: &AppState, shift_id: i64) -> Result<Value, String> {
    let shift = repo::get_by_id(&st.pool, shift_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Shift tidak ditemukan")?;
    let akhir = shift
        .waktu_selesai
        .clone()
        .unwrap_or_else(|| db_str(now_db()));
    hitung(st, &shift, &akhir).await
}
