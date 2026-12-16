use crate::state::AppState;
use crate::utils::time;

pub(super) fn nama_pelanggan(member_nama: Option<&str>, guest: Option<&str>) -> String {
    member_nama
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
        .or_else(|| guest.filter(|s| !s.is_empty()).map(|s| s.to_string()))
        .unwrap_or_else(|| "Guest".into())
}

pub(super) async fn breakdown_counts(
    pool: &sqlx::SqlitePool,
    tanggal: Option<&str>,
    kasir_id: Option<i64>,
    metode: Option<&str>,
    q: Option<&str>,
    tz_name: &str,
) -> sqlx::Result<std::collections::HashMap<String, (i64, i64)>> {
    let mut parts: Vec<String> = Vec::new();
    let mut binds: Vec<String> = Vec::new();
    if let Some(t) = tanggal {
        if let Some((start, end)) = time::day_range_utc_str(t, tz_name) {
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
        parts.push("(COALESCE(t.no_nota,'') LIKE ? OR COALESCE(t.keterangan,'') LIKE ? OR COALESCE(t.operator,'') LIKE ?)".into());
        let like = format!("%{kata}%");
        binds.extend([like.clone(), like.clone(), like]);
    }
    let clause = if parts.is_empty() {
        String::new()
    } else {
        format!(" AND {}", parts.join(" AND "))
    };
    let sql = format!(
        "SELECT CASE WHEN COALESCE(t.metode_pembayaran,'') IN ('','Cash') THEN 'Tunai'
                     ELSE t.metode_pembayaran END AS m,
                COALESCE(SUM(CASE WHEN t.jenis != 'refund_paket' THEN 1 ELSE 0 END),0),
                COALESCE(SUM(CASE WHEN t.jenis = 'refund_paket' THEN 1 ELSE 0 END),0)
         FROM transaksi t WHERE t.jenis NOT IN ('tutup_sesi','pindah_pc'){clause}
         GROUP BY m"
    );
    let mut query = sqlx::query_as::<_, (String, i64, i64)>(&sql);
    for b in &binds {
        query = query.bind(b.clone());
    }
    let rows = query.fetch_all(pool).await?;
    Ok(rows
        .into_iter()
        .map(|(m, count, refund_count)| (m, (count, refund_count)))
        .collect())
}

pub(super) fn meta_warnet(st: &AppState) -> (String, String, String, String) {
    let get = |k: &str, d: &str| {
        st.settings
            .get(k)
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| d.to_string())
    };
    (
        get("warnet_title", "TMBilling"),
        get("warnet_address", "Jl. Merdeka No. 123, Kota"),
        get("warnet_phone", "0812-3456-7890"),
        get("warnet_footer", "Terima kasih, selamat bermain!"),
    )
}
