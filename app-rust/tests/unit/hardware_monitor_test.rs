use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::repositories::hardware::{insert_row, Metrik};
use tmbilling_server::state::AppState;

#[tokio::test]
async fn insert_row_paralel_menghasilkan_id_unik_sesuai_baris() {
    let dir = std::env::temp_dir().join(format!("tm_hw_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    let grup_id: i64 = sqlx::query_scalar("INSERT INTO grup (nama) VALUES ('reguler') RETURNING id")
        .fetch_one(&st.pool).await.unwrap();
    let pc1: i64 = sqlx::query_scalar(
        "INSERT INTO pc (kode, nama, aktif, grup_id) VALUES ('PC-1', 'A', 1, ?) RETURNING id",
    ).bind(grup_id).fetch_one(&st.pool).await.unwrap();
    let pc2: i64 = sqlx::query_scalar(
        "INSERT INTO pc (kode, nama, aktif, grup_id) VALUES ('PC-2', 'B', 1, ?) RETURNING id",
    ).bind(grup_id).fetch_one(&st.pool).await.unwrap();
    let m = Metrik { cpu_usage: 1.0, cpu_temp: 40.0, gpu_temp: 45.0, total_ram: "8GB",
        nic_speed: "1Gbps", motherboard: "X", cpu_name: "Y", gpu_name: "Z", active_window: "w" };
    let (a, b) = tokio::join!(insert_row(&st.pool, pc1, &m), insert_row(&st.pool, pc2, &m));
    let (id1, id2) = (a.unwrap(), b.unwrap());
    assert_ne!(id1, id2);
    let pc_of: i64 = sqlx::query_scalar("SELECT pc_id FROM hardware_monitor WHERE id = ?")
        .bind(id1).fetch_one(&st.pool).await.unwrap();
    assert_eq!(pc_of, pc1);
    let _ = std::fs::remove_dir_all(&dir);
}
