use axum::http::StatusCode;
use serde_json::json;
use super::support::{admin, kirim, seed_transaksi, state};

async fn tambah_menu(st: &tmbilling_server::state::AppState, no_nota: &str, total: i64, metode: &str) {
    let hari = tmbilling_server::utils::time::today_local(&st.cfg.timezone)
        .format("%Y-%m-%d").to_string();
    let stamp = format!("{hari} 10:00:00");
    let menu_id: i64 = sqlx::query_scalar("SELECT id FROM menu_item WHERE nama='Kopi uji'")
        .fetch_one(&st.pool).await.unwrap();
    let tunai = if metode == "Tunai" { total } else { 0 };
    sqlx::query(
        "INSERT INTO transaksi_menu (no_nota, menu_id, jumlah, total_harga, pc_kode, tanggal, kasir_id, tunai, kembalian, metode_pembayaran, operator)
         VALUES (?, ?, 1, ?, 'PC-01', ?, NULL, ?, 0, ?, 'admin')",
    )
    .bind(no_nota).bind(menu_id).bind(total).bind(&stamp).bind(tunai).bind(metode)
    .execute(&st.pool).await.unwrap();
}

#[tokio::test]
async fn kantin_breakdown_metode_total_semua_halaman_dan_filter() {
    let (_dir, st) = state("kantin-breakdown").await;
    let (cookies, _) = admin(&st).await;
    seed_transaksi(&st).await; // TM-uji-001 Tunai 5000
    tambah_menu(&st, "TM-uji-002", 3000, "Tunai").await;
    tambah_menu(&st, "TM-uji-003", 4000, "QRIS").await;
    let hari = tmbilling_server::utils::time::today_local(&st.cfg.timezone)
        .format("%Y-%m-%d").to_string();

    let url1 = format!("/api/v1/kasir/report/laporan/kantin?tanggal={hari}&page=1&per_page=1");
    let r1 = kirim(st.clone(), "GET", &url1, None, &cookies, None).await;
    assert_eq!(r1.status, StatusCode::OK, "{}", r1.body);
    let b1 = r1.json();
    assert_eq!(b1["total"], 3, "{b1}");
    assert_eq!(b1["data"].as_array().unwrap().len(), 1, "{b1}");
    assert_eq!(b1["breakdown_metode"]["Tunai"], json!({"count": 2, "total": 8000}), "{b1}");
    assert_eq!(b1["breakdown_metode"]["QRIS"], json!({"count": 1, "total": 4000}), "{b1}");

    let url2 = format!("/api/v1/kasir/report/laporan/kantin?tanggal={hari}&page=2&per_page=1");
    let b2 = kirim(st.clone(), "GET", &url2, None, &cookies, None).await.json();
    assert_eq!(b2["breakdown_metode"], b1["breakdown_metode"], "{b2}");

    let url3 = format!("/api/v1/kasir/report/laporan/kantin?tanggal={hari}&page=1&per_page=10&metode_pembayaran=QRIS");
    let b3 = kirim(st.clone(), "GET", &url3, None, &cookies, None).await.json();
    assert_eq!(b3["total"], 1, "{b3}");
    assert_eq!(b3["breakdown_metode"], json!({"QRIS": {"count": 1, "total": 4000}}), "{b3}");
}

#[tokio::test]
async fn kantin_breakdown_metode_menormalkan_cash_dan_kosong_jadi_tunai() {
    let (_dir, st) = state("kantin-cash").await;
    let (cookies, _) = admin(&st).await;
    seed_transaksi(&st).await;
    tambah_menu(&st, "TM-uji-002", 3000, "Cash").await;
    tambah_menu(&st, "TM-uji-003", 2000, "").await;
    let hari = tmbilling_server::utils::time::today_local(&st.cfg.timezone)
        .format("%Y-%m-%d").to_string();
    let url = format!("/api/v1/kasir/report/laporan/kantin?tanggal={hari}&metode_pembayaran=Tunai");
    let b = kirim(st.clone(), "GET", &url, None, &cookies, None).await.json();
    assert_eq!(b["total"], 3, "{b}");
    assert_eq!(b["breakdown_metode"], json!({"Tunai": {"count": 3, "total": 10000}}), "{b}");
}
