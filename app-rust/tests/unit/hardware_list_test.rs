use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::repositories::hardware::{insert_row, Metrik};
use tmbilling_server::services::hardware::hardware_service;
use tmbilling_server::state::AppState;

#[tokio::test]
async fn list_mengembalikan_meta_pc_dan_grup_dari_query_batch() {
    let dir = std::env::temp_dir().join(format!("tm_hwlist_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    let grup_id: i64 = sqlx::query_scalar("INSERT INTO grup (nama) VALUES ('vip') RETURNING id")
        .fetch_one(&st.pool).await.unwrap();
    let pc_id: i64 = sqlx::query_scalar(
        "INSERT INTO pc (kode, nama, aktif, grup_id) VALUES ('PC-7', 'Tujuh', 1, ?) RETURNING id",
    ).bind(grup_id).fetch_one(&st.pool).await.unwrap();
    let m = Metrik { cpu_usage: 1.0, cpu_temp: 40.0, gpu_temp: 45.0, total_ram: "8GB",
        nic_speed: "1Gbps", motherboard: "X", cpu_name: "Y", gpu_name: "Z", active_window: "w" };
    insert_row(&st.pool, pc_id, &m).await.unwrap();
    let hasil = hardware_service::list(&st).await.unwrap();
    assert_eq!(hasil.len(), 1);
    assert_eq!(hasil[0]["pc_kode"], "PC-7");
    assert_eq!(hasil[0]["pc_grup_id"], grup_id);
    let _ = std::fs::remove_dir_all(&dir);
}
