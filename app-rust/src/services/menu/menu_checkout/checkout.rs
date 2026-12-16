//! Checkout pesanan menu F&B dan pencatatan transaksi.

use super::super::tz_name;
use super::common::{generate_nota_menu, metode_pembayaran, rupiah};
use crate::models::menu::MenuItem;
use crate::models::user::User;
use crate::repositories::menu as repo;
use crate::repositories::user as user_repo;
use crate::state::AppState;
use crate::utils::{logger, time, validators};
use serde_json::{json, Value};

pub async fn checkout(st: &AppState, data: &Value, kasir: &User) -> Result<Vec<Value>, String> {
    let items = data
        .get("cart_items")
        .and_then(Value::as_array)
        .cloned()
        .filter(|v| !v.is_empty())
        .ok_or_else(|| "Daftar belanjaan kosong atau tidak valid".to_string())?;

    let base_username = kasir
        .username
        .split(" (")
        .next()
        .unwrap_or("")
        .trim()
        .to_string();
    let kasir_row = user_repo::get_by_username(&st.pool, &base_username)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Kasir tidak valid".to_string())?;

    let no_nota = generate_nota_menu(st).await?;
    let tz = tz_name(st).await;
    let tanggal = time::db_str(time::now_db());

    struct Baris {
        menu: MenuItem,
        jumlah: i64,
        subtotal: i64,
    }
    let mut baris: Vec<Baris> = Vec::new();
    let mut total_tagihan: i64 = 0;
    for item in &items {
        let menu_id = item.get("menu_id").and_then(Value::as_i64).unwrap_or(0);
        let jumlah = validators::int_range(
            item.get("jumlah").unwrap_or(&Value::Number(0.into())),
            1,
            1000,
            "Kuantitas pesanan",
        )?;
        let menu = repo::get_by_id(&st.pool, menu_id)
            .await
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Menu dengan ID {menu_id} tidak ditemukan"))?;
        if menu.stok >= 0 && menu.stok < jumlah {
            return Err(format!(
                "Stok '{}' tidak mencukupi (Tersedia: {}, Diminta: {jumlah})",
                menu.nama, menu.stok
            ));
        }
        let subtotal = menu.harga * jumlah;
        total_tagihan += subtotal;
        baris.push(Baris {
            menu,
            jumlah,
            subtotal,
        });
    }

    let metode =
        metode_pembayaran(st, data.get("metode_pembayaran").and_then(Value::as_str)).await?;
    let tunai = validators::int_range(
        data.get("tunai").unwrap_or(&Value::Number(0.into())),
        0,
        1_000_000_000,
        "Uang tunai",
    )?;
    let mut kembalian = 0i64;
    if metode == "Tunai" {
        if tunai < total_tagihan {
            return Err(format!(
                "Uang tunai (Rp {}) kurang dari total tagihan (Rp {})",
                rupiah(tunai),
                rupiah(total_tagihan)
            ));
        }
        kembalian = tunai - total_tagihan;
    }

    // Klaim idempotensi setelah validasi: request yang ditolak tidak membakar kunci retry.
    let kunci = data.get("client_request_id").and_then(Value::as_str);
    let guard = crate::utils::idempotency::IdempotencyGuard::acquire(kunci)?;

    let pc_kode = data
        .get("pc_kode")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let _guard = st.write().await;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let mut baris_trx = Vec::new();
    for b in &baris {
        if b.menu.stok >= 0
            && !repo::decrement_stok_if_available_tx(tx.as_mut(), b.menu.id, b.jumlah)
                .await
                .map_err(|e| e.to_string())?
        {
            return Err(format!("Stok '{}' tidak mencukupi", b.menu.nama));
        }
        let trx_id = repo::insert_transaksi_tx(
            tx.as_mut(),
            &repo::TransaksiBaru {
                no_nota: &no_nota,
                menu_id: b.menu.id,
                jumlah: b.jumlah,
                total_harga: b.subtotal,
                pc_kode,
                kasir_id: kasir_row.id,
                tunai: if tunai > 0 { Some(tunai) } else { None },
                kembalian: if tunai > 0 { Some(kembalian) } else { None },
                metode_pembayaran: &metode,
                operator: &kasir.username,
                tanggal: &tanggal,
            },
        )
        .await
        .map_err(|e| e.to_string())?;
        baris_trx.push((b, trx_id));
    }
    tx.commit().await.map_err(|e| e.to_string())?;
    guard.commit();

    let mut hasil = Vec::new();
    for (b, trx_id) in baris_trx {
        let trx = repo::get_transaksi(&st.pool, trx_id)
            .await
            .map_err(|e| e.to_string())?
            .expect("baris transaksi baru selalu ada");
        logger::audit_json(
            &kasir.username,
            "TRANSAKSI_MENU",
            &format!(
                "Penjualan {} x{} (Total: Rp{}) sukses via {no_nota}",
                b.menu.nama,
                b.jumlah,
                rupiah(b.subtotal)
            ),
            None,
            "",
            "",
            json!({
                "no_nota": no_nota,
                "nama_menu": b.menu.nama,
                "jumlah_qty": b.jumlah,
                "total_harga": b.subtotal,
                "pc_kode": pc_kode,
                "metode_pembayaran": metode,
                "tunai": if tunai > 0 { Some(tunai) } else { None },
                "kembalian": if tunai > 0 { Some(kembalian) } else { None },
            }),
        );
        hasil.push(trx.to_json(&tz));
    }
    Ok(hasil)
}
