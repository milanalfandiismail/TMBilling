use crate::state::AppState;

pub(super) async fn pendapatan_per_kasir(
    st: &AppState,
    lo: &str,
    hi: &str,
) -> Result<(Vec<String>, Vec<i64>), String> {
    // 5. Pendapatan per kasir.
    let baris: Vec<(Option<String>, i64)> = sqlx::query_as(
        "SELECT u.nama_lengkap, COALESCE(SUM(t.jumlah), 0) FROM transaksi t JOIN user u ON u.id = t.user_id \
         WHERE t.dibuat_pada >= ? AND t.dibuat_pada < ? AND t.jumlah != 0 \
         GROUP BY u.id, u.nama_lengkap ORDER BY SUM(t.jumlah) DESC",
    )
    .bind(lo)
    .bind(hi)
    .fetch_all(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    let kasir_labels: Vec<String> = baris
        .iter()
        .map(|(n, _)| n.clone().unwrap_or_default())
        .collect();
    let kasir_data: Vec<i64> = baris.iter().map(|(_, t)| *t).collect();
    Ok((kasir_labels, kasir_data))
}
