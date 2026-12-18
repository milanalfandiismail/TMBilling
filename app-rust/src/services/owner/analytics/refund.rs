use crate::state::AppState;

pub(super) async fn refund_rate(
    st: &AppState,
    lo: &str,
    hi: &str,
) -> Result<(i64, i64, f64), String> {
    // 6. Refund rate: pembelian paket sebagai penyebut.
    let hitung = |extra: &'static str| {
        let pool = st.pool.clone();
        let lo = lo.to_string();
        let hi = hi.to_string();
        async move {
            let sql = format!(
                "SELECT COUNT(*) FROM transaksi WHERE dibuat_pada >= ? AND dibuat_pada < ? \
                 AND paket_id IS NOT NULL AND jenis != 'refund_paket' {extra}"
            );
            sqlx::query_scalar::<_, i64>(&sql)
                .bind(lo)
                .bind(hi)
                .fetch_one(&pool)
                .await
        }
    };
    let total = hitung("").await.map_err(|e| e.to_string())?;
    let refund = hitung("AND is_refunded = 1")
        .await
        .map_err(|e| e.to_string())?;
    let rate = if total > 0 {
        ((refund as f64 / total as f64) * 1000.0).round() / 10.0
    } else {
        0.0
    };
    Ok((total, refund, rate))
}
