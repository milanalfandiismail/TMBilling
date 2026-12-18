use super::common::WARNA;
use crate::state::AppState;

pub(super) async fn top_paket(
    st: &AppState,
    lo: &str,
    hi: &str,
) -> Result<(Vec<String>, Vec<i64>, Vec<&'static str>), String> {
    // 4. Paket terlaris (refund dikecualikan), 5 teratas + Lainnya.
    let baris: Vec<(Option<i64>, Option<String>, i64)> = sqlx::query_as(
        "SELECT t.paket_id, p.nama, COUNT(t.id) FROM transaksi t LEFT JOIN paket p ON p.id = t.paket_id \
         WHERE t.dibuat_pada >= ? AND t.dibuat_pada < ? AND t.paket_id IS NOT NULL \
         AND COALESCE(t.is_refunded, 0) = 0 AND t.jenis != 'refund_paket' \
         GROUP BY t.paket_id ORDER BY COUNT(t.id) DESC",
    )
    .bind(lo)
    .bind(hi)
    .fetch_all(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    let mut paket_labels: Vec<String> = Vec::new();
    let mut paket_data: Vec<i64> = Vec::new();
    for (_, nama, jumlah) in baris.iter().take(5) {
        paket_labels.push(nama.clone().unwrap_or_else(|| "Paket dihapus".into()));
        paket_data.push(*jumlah);
    }
    let sisa: i64 = baris.iter().skip(5).map(|(_, _, j)| *j).sum();
    if sisa > 0 {
        paket_labels.push("Lainnya".into());
        paket_data.push(sisa);
    }
    let paket_warna: Vec<&str> = WARNA.iter().take(paket_labels.len()).copied().collect();
    Ok((paket_labels, paket_data, paket_warna))
}
