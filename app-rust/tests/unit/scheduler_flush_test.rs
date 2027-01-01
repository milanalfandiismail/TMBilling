//! Unit: flush uptime mengembalikan jumlah PC dan menahan delta saat gagal.

use std::sync::Arc;

use tmbilling_server::config::Config;
use tmbilling_server::state::AppState;

async fn state(tag: &str) -> (std::path::PathBuf, Arc<AppState>) {
    let mut dir = std::env::temp_dir();
    dir.push(format!("tm_sched_{tag}_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    (dir, st)
}

#[tokio::test]
async fn flush_uptime_mengembalikan_jumlah_dan_menahan_delta_saat_db_gagal() {
    let (_dir, st) = state("flush_jumlah").await;
    let grup_id: i64 = sqlx::query_scalar("INSERT INTO grup (nama) VALUES ('reguler') RETURNING id")
        .fetch_one(&st.pool).await.unwrap();
    let pc_id: i64 = sqlx::query_scalar(
        "INSERT INTO pc (kode, nama, aktif, grup_id) VALUES ('PC-98', 'PC Uji', 1, ?) RETURNING id",
    ).bind(grup_id).fetch_one(&st.pool).await.unwrap();
    st.uptime.heartbeat(pc_id, true, 1000);
    st.uptime.heartbeat(pc_id, true, 1030);
    let jumlah = tmbilling_server::scheduler::flush_uptime(&st).await.unwrap();
    assert_eq!(jumlah, 1);
    assert_eq!(st.uptime.snapshot().iter().map(|(_, a)| a.online).sum::<i64>(), 0);
    st.uptime.heartbeat(pc_id, true, 2000);
    st.uptime.heartbeat(pc_id, true, 2030);
    sqlx::query("DROP TABLE pc_uptime_log").execute(&st.pool).await.unwrap();
    assert!(tmbilling_server::scheduler::flush_uptime(&st).await.is_err());
    assert!(st.uptime.snapshot().iter().map(|(_, a)| a.online).sum::<i64>() > 0,
        "delta tetap di akumulator saat flush gagal");
}
