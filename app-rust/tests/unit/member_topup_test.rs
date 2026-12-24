use std::sync::Arc;
use tmbilling_server::config::Config;
use tmbilling_server::services::member::member_service;
use tmbilling_server::state::AppState;

#[tokio::test]
async fn tambah_waktu_memakai_tz_dan_paket_prefetch() {
    let dir = std::env::temp_dir().join(format!("tm_memtopup_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let st = Arc::new(AppState::new(Config::load(&dir).unwrap()).await.unwrap());
    let grup_id: i64 = sqlx::query_scalar("INSERT INTO grup (nama) VALUES ('reguler') RETURNING id")
        .fetch_one(&st.pool)
        .await
        .unwrap();
    let paket_id: i64 = sqlx::query_scalar(
        "INSERT INTO paket (nama, durasi_menit, harga, kadaluarsa_hari, grup_id, aktif) VALUES ('1 jam', 60, 5000, 30, ?, 1) RETURNING id",
    )
    .bind(grup_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();
    let member_id: i64 = sqlx::query_scalar(
        "INSERT INTO member (username, password_hash, grup_id, aktif, waktu_tersimpan) VALUES ('budi', 'x', ?, 1, 0) RETURNING id",
    )
    .bind(grup_id)
    .fetch_one(&st.pool)
    .await
    .unwrap();
    member_service::tambah_waktu(&st, member_id, &[(paket_id, 2)], None, "admin", None)
        .await
        .unwrap();
    let saldo: i64 = sqlx::query_scalar("SELECT waktu_tersimpan FROM member WHERE id = ?")
        .bind(member_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(saldo, 120);
    let nota: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM transaksi WHERE member_id = ?")
        .bind(member_id)
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(nota, 1);
    let _ = std::fs::remove_dir_all(&dir);
}
