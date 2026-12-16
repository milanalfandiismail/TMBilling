use super::render_with;
use minijinja::Value;
use serde_json::json;

#[test]
fn render_member_login_dan_dashboard_sukses() {
    let base = json!({
        "warnet_title": "TMBilling Test",
        "v_cache": "1",
        "version": "2.0.0",
        "member": {
            "username": "budi",
            "nama_lengkap": "Budi Santoso",
            "email": "budi@example.com",
            "no_hp": "08123456789",
            "waktu_tersimpan": 125,
            "kadaluarsa_pada": "2026-12-31 23:59:00",
            "dibuat_pada": "2026-01-01 10:00:00",
            "aktif": true,
            "grup": { "nama": "VIP" }
        },
        "total_play_hours": 12.5,
        "total_spent": 150000,
        "sesi_history": [{
            "menit_terpakai": 65,
            "pc": { "kode": "PC-01" },
            "mulai_pada": "2026-11-25 10:00:00",
            "selesai_pada": null,
            "status": "aktif"
        }],
        "sesi_pagination": {
            "page": 1, "pages": 2, "total": 11,
            "has_prev": false, "prev_num": 0,
            "has_next": true, "next_num": 2
        },
        "transaksi_history": [{
            "jenis": "beli_paket_member",
            "jumlah": 50000,
            "keterangan": "Paket 5 Jam",
            "dibuat_pada": "2026-11-25 09:30:00",
            "is_refunded": false,
            "menit": 300,
            "no_nota": "INV-001",
            "jenis_display": "Beli Paket"
        }],
        "tx_pagination": {
            "page": 1, "pages": 2, "total": 11,
            "has_prev": false, "prev_num": 0,
            "has_next": true, "next_num": 2
        }
    });
    let login_html = render_with("public/member/login.html", Value::from_serialize(&base), "csrf-1").unwrap();
    assert!(login_html.contains("TMBilling Test"));
    let dash_html = render_with("public/member/dashboard.html", Value::from_serialize(&base), "csrf-2").unwrap();
    assert!(dash_html.contains("Rp 150.000"));
    assert!(dash_html.contains("Rp 50.000"));
    assert!(dash_html.contains("PC-01"));
}
