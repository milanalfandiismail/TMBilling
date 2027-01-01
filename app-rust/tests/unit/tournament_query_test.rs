use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::services::tournament::tournament_service;
use tmbilling_server::state::AppState;

#[tokio::test]
async fn list_dan_detail_memakai_batch_tahap_dan_match() {
    let dir = std::env::temp_dir().join(format!("tm_tourn_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    let tid: i64 = sqlx::query_scalar(
        "INSERT INTO turnamen (nama, status) VALUES ('Cup', 'berlangsung') RETURNING id",
    )
    .fetch_one(&st.pool)
    .await
    .unwrap();
    let sid: i64 = sqlx::query_scalar(
        "INSERT INTO turnamen_tahap (turnamen_id, nama, tipe_format, urutan, status) VALUES (?, 'Final', 'single_elimination', 1, 'berlangsung') RETURNING id",
    )
    .bind(tid)
    .fetch_one(&st.pool)
    .await
    .unwrap();
    sqlx::query("INSERT INTO turnamen_tim (turnamen_id, nama_tim, status_aktif) VALUES (?, 'A', 1)")
        .bind(tid)
        .execute(&st.pool)
        .await
        .unwrap();
    sqlx::query(
        "INSERT INTO turnamen_match (turnamen_id, tahap_id, round_number, match_number) VALUES (?, ?, 1, 1)",
    )
    .bind(tid)
    .bind(sid)
    .execute(&st.pool)
    .await
    .unwrap();
    let daftar = tournament_service::list(&st).await.unwrap();
    let t = &daftar["tournaments"][0];
    assert_eq!(t["teams_count"], 1);
    assert_eq!(t["stages"].as_array().unwrap().len(), 1);
    let detail = tournament_service::detail(&st, tid).await.unwrap();
    assert_eq!(detail["matches"][sid.to_string()].as_array().unwrap().len(), 1);
    let _ = std::fs::remove_dir_all(&dir);
}
