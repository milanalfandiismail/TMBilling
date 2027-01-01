use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::services::member::member_service;
use tmbilling_server::state::AppState;

#[tokio::test]
async fn list_mengembalikan_nama_grup_dari_batch() {
    let dir = std::env::temp_dir().join(format!("tm_memlist_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    let grup_id: i64 = sqlx::query_scalar(
        "INSERT INTO grup (nama, warna) VALUES ('reguler', '#112233') RETURNING id",
    )
    .fetch_one(&st.pool)
    .await
    .unwrap();
    for u in ["budi", "sari"] {
        sqlx::query(
            "INSERT INTO member (username, password_hash, grup_id, aktif, waktu_tersimpan) VALUES (?, 'x', ?, 1, 0)",
        )
        .bind(u)
        .bind(grup_id)
        .execute(&st.pool)
        .await
        .unwrap();
    }
    let hasil = member_service::list(
        &st,
        member_service::ListQuery {
            q: None,
            grup: None,
            page: 1,
            per_page: 10,
            sort_by: "id",
            order: "asc",
            include_arsip: false,
        },
    )
    .await
    .unwrap();
    assert_eq!(hasil["total"], 2);
    let members = hasil["members"].as_array().unwrap();
    assert_eq!(members.len(), 2);
    assert_eq!(members[0]["grup"], "reguler");
    assert_eq!(members[0]["grup_warna"], "#112233");
    let _ = std::fs::remove_dir_all(&dir);
}
