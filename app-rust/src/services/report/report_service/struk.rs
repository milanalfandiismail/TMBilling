use serde_json::{json, Value};

use super::common::{meta_warnet, nama_pelanggan};
use super::types::{Hasil, Salah};
use crate::repositories::{menu as menu_repo, transaksi as trx_repo, user as user_repo};
use crate::state::AppState;
use crate::utils::time;

pub async fn struk(st: &AppState, identifier: &str) -> Hasil<Value> {
    let t = if let Ok(id) = identifier.parse::<i64>() {
        trx_repo::get_by_id(&st.pool, id).await?
    } else if let Some(t) = trx_repo::get_by_no_nota(&st.pool, identifier).await? {
        Some(t)
    } else {
        let bersih: String = identifier.trim_start_matches(['T', 'S']).to_string();
        match bersih.parse::<i64>() {
            Ok(id) => trx_repo::get_by_id(&st.pool, id).await?,
            Err(_) => None,
        }
    };
    let t = t.ok_or_else(|| Salah::baru(404, "Data transaksi tidak ditemukan"))?;

    type TxDetailRow = (
        Option<String>,
        Option<String>,
        Option<String>,
        Option<String>,
        Option<String>,
    );
    let detail: Option<TxDetailRow> = sqlx::query_as(
        "SELECT m.nama_lengkap, m.username, s.nama_guest, s.tipe, p.kode
             FROM transaksi t
             LEFT JOIN member m ON m.id = t.member_id
             LEFT JOIN sesi s ON s.id = t.sesi_id
             LEFT JOIN pc p ON p.id = s.pc_id
             WHERE t.id = ?",
    )
    .bind(t.id)
    .fetch_optional(&st.pool)
    .await?;
    let (member_nama, _member_user, guest, tipe, pc_kode) =
        detail.unwrap_or((None, None, None, None, None));

    let kasir = match t.user_id {
        Some(uid) => user_repo::get_by_id(&st.pool, uid).await?.map(|u| {
            u.nama_lengkap
                .clone()
                .filter(|s| !s.is_empty())
                .unwrap_or(u.username.clone())
        }),
        None => None,
    };

    let keterangan = match (&t.paket_nama, t.menit, t.paket_durasi_menit) {
        (Some(paket), menit, Some(durasi)) if durasi > 0 => {
            let qty = (menit / durasi).max(1);
            if qty > 1 {
                format!("Paket {paket} {qty}x")
            } else {
                format!("Paket {paket}")
            }
        }
        _ => t
            .keterangan
            .clone()
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Transaksi Warnet".into()),
    };
    let (title, address, phone, footer) = meta_warnet(st);
    let tz = crate::services::settings::settings_service::active_timezone(st).await;

    Ok(json!({
        "no_nota": t.no_nota.clone().unwrap_or_else(|| format!("OLD-{}", t.id)),
        "tanggal": t.dibuat_pada.as_deref().and_then(time::parse_dt)
            .map(|d| time::format_display(d, &tz)).unwrap_or_default(),
        "pc_kode": pc_kode.unwrap_or_else(|| "-".into()),
        "tipe": tipe.unwrap_or_else(|| "topup".into()),
        "nama_pelanggan": nama_pelanggan(member_nama.as_deref(), guest.as_deref()),
        "rincian": [{
            "keterangan": keterangan,
            "durasi": t.menit,
            "harga": t.jumlah,
        }],
        "total_durasi": t.menit,
        "total_harga": t.jumlah,
        "kasir": kasir.unwrap_or_else(|| "Kasir".into()),
        "kasir_id": t.user_id,
        "payment_method": t.metode_pembayaran.clone().unwrap_or_else(|| "Tunai".into()),
        "warnet_title": title,
        "warnet_address": address,
        "warnet_phone": phone,
        "warnet_footer": footer,
    }))
}

pub async fn struk_menu(st: &AppState, t_menu_id: i64) -> Hasil<Value> {
    let pertama = menu_repo::get_transaksi(&st.pool, t_menu_id)
        .await?
        .ok_or_else(|| Salah::baru(404, "Data transaksi menu tidak ditemukan"))?;

    let semua = if !pertama.no_nota.is_empty() {
        let nota = pertama.no_nota.clone();
        {
            sqlx::query_as::<_, crate::models::menu::TransaksiMenu>(
                "SELECT tm.*, m.nama AS menu_nama, m.harga AS menu_harga,
                        u.nama_lengkap AS kasir_nama, u.username AS kasir_username
                 FROM transaksi_menu tm
                 LEFT JOIN menu_item m ON m.id = tm.menu_id
                 LEFT JOIN user u ON u.id = tm.kasir_id
                 WHERE tm.no_nota = ? ORDER BY tm.id",
            )
            .bind(nota)
            .fetch_all(&st.pool)
            .await?
        }
    } else {
        vec![pertama.clone()]
    };

    let mut rincian = Vec::new();
    let mut total_harga = 0i64;
    let mut total_qty = 0i64;
    for tm in &semua {
        rincian.push(json!({
            "keterangan": crate::utils::helpers::persen_dekode(&tm.menu_nama.clone().unwrap_or_else(|| "Menu Terhapus".into())),
            "durasi": tm.jumlah,
            "harga": tm.total_harga,
        }));
        total_harga += tm.total_harga;
        total_qty += tm.jumlah;
    }
    let kasir = pertama
        .kasir_nama
        .clone()
        .filter(|s| !s.is_empty())
        .or(pertama.kasir_username.clone())
        .unwrap_or_else(|| "Kasir".into());
    let (title, address, phone, footer) = (
        meta_warnet(st).0,
        meta_warnet(st).1,
        meta_warnet(st).2,
        st.settings
            .get("warnet_footer")
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "Terima kasih atas kunjungan Anda!".into()),
    );
    let tz = crate::services::settings::settings_service::active_timezone(st).await;

    Ok(json!({
        "no_nota": if pertama.no_nota.is_empty() { format!("ID-{}", pertama.id) } else { pertama.no_nota.clone() },
        "tanggal": pertama.tanggal.map(|d| time::format_display(d, &tz)).unwrap_or_default(),
        "pc_kode": pertama.pc_kode.clone().unwrap_or_else(|| "-".into()),
        "tipe": "kantin",
        "nama_pelanggan": "Pelanggan POS",
        "rincian": rincian,
        "total_durasi": total_qty,
        "total_harga": total_harga,
        "kasir": kasir,
        "kasir_id": pertama.kasir_id,
        "payment_method": pertama.metode_pembayaran.clone().unwrap_or_else(|| "Tunai".into()),
        "tunai": pertama.tunai,
        "kembalian": pertama.kembalian,
        "warnet_title": title,
        "warnet_address": address,
        "warnet_phone": phone,
        "warnet_footer": footer,
    }))
}
