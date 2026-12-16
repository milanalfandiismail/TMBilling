//! Filter dan label transaksi portal member.

pub fn member_tx_filter_clause(filter: &str) -> &'static str {
    match filter {
        "beli_tambah_waktu" => "jenis IN ('beli_paket_member', 'beli_paket_guest', 'tambah_waktu_sesi', 'tambah_waktu_guest')",
        "refund" => "(jenis IN ('refund_paket', 'blackout_refund') OR COALESCE(is_refunded, 0) = 1)",
        _ => "(jenis IN ('beli_paket_member', 'beli_paket_guest', 'tambah_waktu_sesi', 'tambah_waktu_guest', 'refund_paket', 'blackout_refund') OR COALESCE(is_refunded, 0) = 1)",
    }
}

pub fn member_tx_jenis_display(jenis: &str) -> &'static str {
    match jenis {
        "beli_paket_member" | "beli_paket_guest" | "tambah_waktu_sesi" | "tambah_waktu_guest" => {
            "Beli Paket - Tambah Waktu"
        }
        "refund_paket" | "blackout_refund" => "Refund",
        _ => "Lainnya",
    }
}
