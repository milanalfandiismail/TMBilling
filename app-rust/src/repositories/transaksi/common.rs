use sqlx::SqlitePool;

pub(super) const SELECT: &str =
    "SELECT t.id, t.sesi_id, t.member_id, t.paket_id, t.user_id, t.jenis, \
    COALESCE(t.jumlah, 0) AS jumlah, COALESCE(t.menit, 0) AS menit, t.keterangan, \
    t.dibuat_pada, t.no_nota, COALESCE(t.is_refunded, 0) AS is_refunded, \
    t.metode_pembayaran, t.operator, p.nama AS paket_nama, p.durasi_menit AS paket_durasi_menit, \
    COALESCE(NULLIF(m.nama_lengkap, ''), m.username) AS member_nama, \
    s.nama_guest AS guest_nama, pck.kode AS pc_kode \
    FROM transaksi t LEFT JOIN paket p ON p.id = t.paket_id \
    LEFT JOIN member m ON m.id = t.member_id \
    LEFT JOIN sesi s ON s.id = t.sesi_id \
    LEFT JOIN pc pck ON pck.id = s.pc_id";

// ---------- Laporan ----------

/// Klausa WHERE laporan. Semua nilai di-bind sebagai TEXT; SQLite menerapkan
/// affinity kolom sehingga perbandingan dengan INTEGER tetap cocok.
pub(super) fn filter_sql(
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    metode: Option<&str>,
    q: Option<&str>,
    tz_name: &str,
) -> (String, Vec<String>) {
    let mut parts: Vec<String> = Vec::new();
    let mut binds: Vec<String> = Vec::new();
    if let Some(t) = tanggal {
        if let Some((start, end)) = crate::utils::time::day_range_utc_str(t, tz_name) {
            parts.push("(t.dibuat_pada >= ? AND t.dibuat_pada < ?)".into());
            binds.push(start);
            binds.push(end);
        } else {
            parts.push("1=0".into());
        }
    }
    if let Some(k) = kasir_id {
        parts.push("t.user_id = ?".into());
        binds.push(k.to_string());
    }
    if let Some(m) = metode {
        parts.push("(CASE WHEN COALESCE(t.metode_pembayaran,'') IN ('','Cash') THEN 'Tunai' ELSE t.metode_pembayaran END) = ?".into());
        binds.push(m.to_string());
    }
    if let Some(kata) = q.filter(|k| !k.is_empty()) {
        parts.push(
            "(COALESCE(t.no_nota,'') LIKE ? OR COALESCE(t.keterangan,'') LIKE ? OR COALESCE(t.operator,'') LIKE ?)".into(),
        );
        let like = format!("%{kata}%");
        binds.extend([like.clone(), like.clone(), like]);
    }
    let clause = if parts.is_empty() {
        String::new()
    } else {
        format!(" AND {}", parts.join(" AND "))
    };
    (clause, binds)
}

pub(super) async fn scalar(sql: &str, binds: &[String], pool: &SqlitePool) -> sqlx::Result<i64> {
    let mut q = sqlx::query_scalar::<_, i64>(sql);
    for b in binds {
        q = q.bind(b.clone());
    }
    q.fetch_one(pool).await
}

pub(super) const BILLING: &str =
    "t.jumlah > 0 AND t.jenis NOT IN ('tutup_sesi','pindah_pc','refund_paket')";
