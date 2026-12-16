use crate::repositories::shift as repo;
use crate::services::settings::settings_service;
use crate::state::AppState;
use crate::utils::time::{format_display, parse_dt};

/// Format ribuan `12.345.678` seperti f-string `:,.0f` Python.
pub fn ribuan(n: i64) -> String {
    let negatif = n < 0;
    let digits = n.abs().to_string();
    let mut out = String::new();
    for (i, ch) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i).is_multiple_of(3) {
            out.push('.');
        }
        out.push(ch);
    }
    if negatif {
        format!("-{out}")
    } else {
        out
    }
}

fn tengah(teks: &str, lebar: usize) -> String {
    let len = teks.chars().count();
    if len >= lebar {
        return teks.to_string();
    }
    let kiri = (lebar - len) / 2;
    format!("{}{teks}", " ".repeat(kiri))
}

fn baris(kiri: &str, kanan: &str) -> String {
    let space = 32isize - kiri.chars().count() as isize - kanan.chars().count() as isize;
    if space < 1 {
        format!("{kiri} {kanan}")
    } else {
        format!("{kiri}{}{kanan}", " ".repeat(space as usize))
    }
}

pub async fn receipt_text(st: &AppState, shift_id: i64) -> Result<String, String> {
    let shift = repo::get_by_id(&st.pool, shift_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Shift tidak ditemukan")?;
    let warnet = settings_service::get_or(st, "warnet_name", "TM BILLING WARNET").await;
    let kasir = shift.kasir_label();
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let w_mulai = shift
        .waktu_mulai
        .as_deref()
        .and_then(parse_dt)
        .map(|d| format_display(d, &tz))
        .unwrap_or_default();
    let w_selesai = shift
        .waktu_selesai
        .as_deref()
        .and_then(parse_dt)
        .map(|d| format_display(d, &tz))
        .unwrap_or_else(|| "-".into());

    let mut lines = vec![
        tengah(&warnet.to_uppercase(), 32),
        tengah("STRUK SERAH TERIMA SHIFT", 32),
        "-".repeat(32),
        baris("No Shift:", &format!("#{}", shift.id)),
        baris("Kasir   :", &kasir.chars().take(18).collect::<String>()),
        baris("Mulai   :", &w_mulai),
        baris("Selesai :", &w_selesai),
        "-".repeat(32),
        baris("Modal Awal  :", &format!("Rp {}", ribuan(shift.modal_awal))),
        baris(
            "Pend.Billing:",
            &format!("Rp {}", ribuan(shift.total_billing)),
        ),
        baris(
            "Pend.Kantin :",
            &format!("Rp {}", ribuan(shift.total_kantin)),
        ),
    ];

    let mut tunai_total: Option<i64> = None;
    let mut rincian_rusak = false;
    if let Some(detail) = shift.detail_metode() {
        tunai_total = detail["tunai"]["total"].as_i64();
        if let Some(items) = detail["non_tunai"].as_array() {
            for item in items {
                let total = item["total"].as_i64().unwrap_or(0);
                if total > 0 {
                    let nama = item["method"].as_str().unwrap_or("Non-Tunai");
                    let label = format!("{}:", nama.chars().take(14).collect::<String>());
                    lines.push(baris(&label, &format!("Rp {}", ribuan(total))));
                }
            }
        }
    } else if shift.detail_metode_json.is_some() {
        rincian_rusak = true;
    }
    if rincian_rusak {
        lines.push(baris("RINCIAN BAYAR:", "TIDAK TERBACA"));
    }
    if tunai_total.is_none() && shift.total_qris > 0 {
        lines.push(baris(
            "Total QRIS  :",
            &format!("Rp {}", ribuan(shift.total_qris)),
        ));
    }
    if shift.total_refund > 0 {
        lines.push(baris(
            "Total Refund:",
            &format!("Rp {}", ribuan(shift.total_refund)),
        ));
    }
    lines.push("-".repeat(32));

    let seharusnya = match tunai_total {
        Some(t) => shift.modal_awal + t,
        None => shift.modal_awal + shift.total_billing + shift.total_kantin - shift.total_qris,
    };
    lines.push(baris(
        "Uang Seharusnya:",
        &format!("Rp {}", ribuan(seharusnya)),
    ));
    match shift.uang_fisik {
        None => {
            lines.push(baris("Uang Fisik Laci:", "BELUM DIHITUNG"));
            lines.push(baris("Selisih Uang   :", "PENUTUPAN PAKSA"));
        }
        Some(fisik) => {
            lines.push(baris("Uang Fisik Laci:", &format!("Rp {}", ribuan(fisik))));
            let selisih = shift.selisih.unwrap_or(0);
            let teks = if selisih == 0 {
                "Rp 0 (PAS)".to_string()
            } else if selisih > 0 {
                format!("+Rp {} (LEBIH)", ribuan(selisih))
            } else {
                format!("-Rp {} (KURANG)", ribuan(selisih.abs()))
            };
            lines.push(baris("Selisih Uang   :", &teks));
        }
    }
    if let Some(catatan) = shift.catatan.clone().filter(|c| !c.is_empty()) {
        lines.push("-".repeat(32));
        lines.push("Catatan:".into());
        lines.push(catatan);
    }
    lines.push("=".repeat(32));
    lines.push(tengah("Tanda Tangan Kasir", 32));
    lines.push(String::new());
    lines.push(String::new());
    lines.push(tengah(&format!("({kasir})"), 32));
    lines.push("-".repeat(32));
    lines.push(tengah("SIMPAN STRUK INI UNTUK AUDIT", 32));
    lines.push(String::new());
    Ok(lines.join("\n"))
}
