//! Sumber tunggal hitungan sisa/terpakai menit sesi.
//!
//! Port 1:1 `Sesi.hitung_sisa_pada`, `menit_terpakai`, `sisa_menit`, dan
//! `sisa_detik` dari Python 1.6.5 (archive-1.6.5/app/models/sesi/sesi.py).
//! Model, dashboard, portal member, dan audit blackout wajib lewat sini;
//! jalur SQL memakai `repositories::sql_fragments::MENIT_TERPAKAI_SQL`.

use chrono::NaiveDateTime;

use crate::utils::time::parse_dt;

/// Basis perhitungan; diisi dari `models::sesi::Sesi` atau baris ringkas dashboard.
#[derive(Debug, Clone, Copy)]
pub struct BasisSisa<'a> {
    pub tipe: &'a str,
    pub mulai_pada: Option<&'a str>,
    pub selesai_pada: Option<&'a str>,
    pub waktu_mulai_sesi: Option<&'a str>,
    pub durasi_beli_menit: i64,
    /// Menit yang dikembalikan akibat pause blackout.
    pub menit_pause_total: i64,
    pub waktu_tersimpan_awal: i64,
    pub member_waktu_tersimpan: Option<i64>,
}

fn dt(v: Option<&str>) -> Option<NaiveDateTime> {
    v.and_then(parse_dt)
}

/// Jam mulai live: guest memakai `mulai_pada`; tipe lain memakai
/// `waktu_mulai_sesi` (fallback `mulai_pada` bila kosong).
pub fn awal_live(b: &BasisSisa<'_>) -> Option<NaiveDateTime> {
    if b.tipe == "guest" {
        dt(b.mulai_pada)
    } else {
        dt(b.waktu_mulai_sesi).or_else(|| dt(b.mulai_pada))
    }
}

/// Sisa menit pada titik waktu tertentu (audit blackout).
pub fn hitung_sisa_pada(b: &BasisSisa<'_>, acuan: NaiveDateTime) -> i64 {
    let awal = if b.tipe == "member" {
        dt(b.waktu_mulai_sesi)
    } else {
        dt(b.mulai_pada)
    };
    let Some(awal) = awal else { return 0 };
    let modal = if b.tipe == "member" {
        b.waktu_tersimpan_awal
    } else {
        b.durasi_beli_menit
    };
    let terpakai = (acuan - awal).num_seconds() / 60;
    // Modal ditambah pause: menit selama blackout tidak dipakai.
    (modal + b.menit_pause_total - terpakai).max(0)
}

/// Menit terpakai efektif sampai `selesai_pada` (atau `now` bila berjalan).
pub fn menit_terpakai(b: &BasisSisa<'_>, now: NaiveDateTime) -> i64 {
    let awal = if b.tipe == "guest" {
        dt(b.mulai_pada)
    } else {
        dt(b.waktu_mulai_sesi)
    };
    let Some(awal) = awal else { return 0 };
    let akhir = dt(b.selesai_pada).unwrap_or(now);
    let raw = ((akhir - awal).num_seconds() / 60).max(0);
    (raw - b.menit_pause_total).max(0)
}

/// Sisa menit real-time (dipakai dashboard & daftar sesi).
pub fn sisa_menit(b: &BasisSisa<'_>, now: NaiveDateTime) -> i64 {
    if b.tipe == "guest" {
        return (b.durasi_beli_menit - menit_terpakai(b, now)).max(0);
    }
    if let Some(awal) = dt(b.waktu_mulai_sesi) {
        if b.waktu_tersimpan_awal > 0 {
            let akhir = dt(b.selesai_pada).unwrap_or(now);
            let raw = ((akhir - awal).num_seconds() / 60).max(0);
            let terpakai = (raw - b.menit_pause_total).max(0);
            return (b.waktu_tersimpan_awal - terpakai).max(0);
        }
    }
    b.member_waktu_tersimpan.unwrap_or(0)
}

/// Sisa detik eksak untuk jam klien.
pub fn sisa_detik(b: &BasisSisa<'_>, now: NaiveDateTime) -> i64 {
    if b.tipe == "member" && b.waktu_tersimpan_awal <= 0 {
        return b.member_waktu_tersimpan.unwrap_or(0) * 60;
    }
    let Some(awal) = awal_live(b) else {
        return b.member_waktu_tersimpan.unwrap_or(0) * 60;
    };
    let akhir = dt(b.selesai_pada).unwrap_or(now);
    let raw = (akhir - awal).num_seconds().max(0);
    let terpakai = (raw - b.menit_pause_total * 60).max(0);
    let dasar = if b.tipe == "guest" {
        b.durasi_beli_menit * 60
    } else {
        b.waktu_tersimpan_awal * 60
    };
    (dasar - terpakai).max(0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::NaiveDateTime;

    fn jam(s: &str) -> NaiveDateTime {
        parse_dt(s).unwrap()
    }

    fn guest<'a>(mulai: &'a str, durasi: i64) -> BasisSisa<'a> {
        BasisSisa {
            tipe: "guest",
            mulai_pada: Some(mulai),
            selesai_pada: None,
            waktu_mulai_sesi: None,
            durasi_beli_menit: durasi,
            menit_pause_total: 0,
            waktu_tersimpan_awal: 0,
            member_waktu_tersimpan: None,
        }
    }

    #[test]
    fn guest_berjalan_memotong_menit_utuh() {
        let b = guest("2025-01-01 10:00:00", 60);
        assert_eq!(sisa_menit(&b, jam("2025-01-01 10:10:59")), 50);
        assert_eq!(sisa_menit(&b, jam("2025-01-01 10:11:00")), 49);
        assert_eq!(sisa_menit(&b, jam("2025-01-01 12:00:00")), 0);
    }

    #[test]
    fn member_memakai_modal_saldo_dan_jam_mulai_sesi() {
        let b = BasisSisa {
            tipe: "member",
            mulai_pada: Some("2025-01-01 09:00:00"),
            selesai_pada: None,
            waktu_mulai_sesi: Some("2025-01-01 10:00:00"),
            durasi_beli_menit: 0,
            menit_pause_total: 0,
            waktu_tersimpan_awal: 30,
            member_waktu_tersimpan: Some(30),
        };
        assert_eq!(sisa_menit(&b, jam("2025-01-01 10:20:30")), 10);
        assert_eq!(sisa_detik(&b, jam("2025-01-01 10:20:30")), 10 * 60 - 30);
    }

    #[test]
    fn member_tanpa_modal_memakai_saldo_member() {
        let b = BasisSisa {
            tipe: "member",
            mulai_pada: Some("2025-01-01 10:00:00"),
            selesai_pada: None,
            waktu_mulai_sesi: Some("2025-01-01 10:00:00"),
            durasi_beli_menit: 60,
            menit_pause_total: 0,
            waktu_tersimpan_awal: 0,
            member_waktu_tersimpan: Some(45),
        };
        assert_eq!(sisa_menit(&b, jam("2025-01-01 10:30:00")), 45);
    }

    #[test]
    fn sesi_selesai_memakai_selesai_pada() {
        let mut b = guest("2025-01-01 10:00:00", 60);
        b.selesai_pada = Some("2025-01-01 10:25:00");
        assert_eq!(sisa_menit(&b, jam("2025-01-01 15:00:00")), 35);
        assert_eq!(menit_terpakai(&b, jam("2025-01-01 15:00:00")), 25);
    }

    #[test]
    fn hitung_sisa_pada_sama_dengan_rumus_lama() {
        let b = guest("2025-01-01 10:00:00", 60);
        assert_eq!(hitung_sisa_pada(&b, jam("2025-01-01 10:15:00")), 45);
    }
}
