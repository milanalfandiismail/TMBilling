//! Helper metode pembayaran, format rupiah, dan nomor nota menu.

use super::super::tz_name;
use crate::repositories::menu as repo;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::time;

const METODE_DEFAULT: [&str; 5] = ["Tunai", "QRIS", "Transfer", "Transfer Bank", "Deposit"];

pub async fn metode_pembayaran(st: &AppState, raw: Option<&str>) -> Result<String, String> {
    let raw = raw
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Tunai");
    let mut pilihan: Vec<String> = METODE_DEFAULT.iter().map(|s| s.to_string()).collect();
    if let Some(conf) = settings_service::get(st, "payment_methods").await {
        for item in conf.split(',').map(str::trim).filter(|s| !s.is_empty()) {
            if !pilihan
                .iter()
                .any(|p| p.to_lowercase() == item.to_lowercase())
            {
                pilihan.push(item.to_string());
            }
        }
    }
    pilihan
        .iter()
        .find(|p| p.to_lowercase() == raw.to_lowercase())
        .cloned()
        .ok_or_else(|| {
            format!(
                "Metode pembayaran tidak valid. Pilihan yang tersedia: {}",
                pilihan.join(", ")
            )
        })
}

pub(super) fn rupiah(n: i64) -> String {
    let s = n.abs().to_string();
    let mut out = String::new();
    for (i, ch) in s.chars().enumerate() {
        if i > 0 && (s.len() - i).is_multiple_of(3) {
            out.push('.');
        }
        out.push(ch);
    }
    if n < 0 {
        format!("-{out}")
    } else {
        out
    }
}

pub async fn generate_nota_menu(st: &AppState) -> Result<String, String> {
    let tz = tz_name(st).await;
    let date_str = time::today_local(&tz).format("%Y%m%d").to_string();
    let seq = repo::max_nota_seq(&st.pool, &date_str)
        .await
        .map_err(|e| e.to_string())?
        + 1;
    Ok(format!(
        "TMM-{date_str}-{:03}-{:06x}",
        seq,
        rand::random::<u32>() & 0xFF_FFFF
    ))
}
