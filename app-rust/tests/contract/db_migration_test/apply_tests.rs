//! Kontrak penerapan impor database.

use super::support::{apply, buka_berkas, fixture, login, preview, state};
use axum::http::StatusCode;

#[tokio::test]
async fn apply_menyalin_data_dan_membuat_safety_backup() {
    let (_dir, st) = state("apply").await;
    let sesi = login(st.clone()).await;
    let sumber = std::env::temp_dir().join(format!("tm_sumber_{}.db", std::process::id()));
    std::fs::copy(fixture("warnet_legacy.db"), &sumber).unwrap();
    let pool = buka_berkas(&sumber).await;
    for sql in [
        "INSERT INTO grup (id, nama) VALUES (1, 'Reguler')",
        "INSERT INTO pc (id, kode, nama, grup_id) VALUES (1, 'PC-01', 'Meja 1', 1)",
        "INSERT INTO member (id, username, password_hash, grup_id) VALUES (1, 'legacy_marker', 'x', 1)",
        "INSERT INTO sesi (id, tipe, member_id, pc_id, status, nama_guest) VALUES (1, 'member', 1, 1, 'selesai', NULL)",
        "INSERT INTO transaksi (id, sesi_id, member_id, jenis, jumlah) VALUES (1, 1, 1, 'tutup_sesi', 0)",
    ] {
        sqlx::query(sql).execute(&pool).await.unwrap();
    }
    pool.close().await;
    let bytes = std::fs::read(&sumber).unwrap();
    let (status, pratinjau) = preview(st.clone(), &sesi, &bytes).await;
    assert_eq!(status, StatusCode::OK, "{pratinjau}");
    let token = pratinjau["token"].as_str().unwrap().to_string();

    let (status, body) = apply(st.clone(), &sesi, &token).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["result"]["tables_imported"], 10, "{body}");
    assert!(body["result"]["safety_backup"]
        .as_str()
        .unwrap()
        .starts_with("pre_import_"));
    let n: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM member WHERE username='legacy_marker'")
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(n, 1);
    let sesi_lama: (i64, Option<String>) =
        sqlx::query_as("SELECT is_afk, nama_guest FROM sesi WHERE id=1")
            .fetch_one(&st.pool)
            .await
            .unwrap();
    assert_eq!(sesi_lama, (0, None));
    let rev: String = sqlx::query_scalar("SELECT version_num FROM alembic_version")
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(rev, tmbilling_server::db::migrate::HEAD_REVISION);
    let whitelist: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM settings WHERE key='ip_whitelist_enabled'")
            .fetch_one(&st.pool)
            .await
            .unwrap();
    assert_eq!(whitelist, 1, "default settings harus diisi ulang");
}

#[tokio::test]
async fn apply_menolak_database_bukan_tmbilling_tanpa_mengubah_data() {
    let (_dir, st) = state("bukan").await;
    let sesi = login(st.clone()).await;
    let lain = std::env::temp_dir().join(format!("tm_lain_{}.db", std::process::id()));
    let pool = buka_berkas(&lain).await;
    sqlx::query("CREATE TABLE foo (id INTEGER)")
        .execute(&pool)
        .await
        .unwrap();
    pool.close().await;
    let bytes = std::fs::read(&lain).unwrap();
    let (status, body) = preview(st.clone(), &sesi, &bytes).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let token = body["token"].as_str().unwrap().to_string();
    let sebelum: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM user")
        .fetch_one(&st.pool)
        .await
        .unwrap();
    let (status, body) = apply(st.clone(), &sesi, &token).await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");
    let sesudah: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM user")
        .fetch_one(&st.pool)
        .await
        .unwrap();
    assert_eq!(sebelum, sesudah);
}

#[tokio::test]
async fn apply_menolak_token_tidak_valid() {
    let (_dir, st) = state("token").await;
    let sesi = login(st.clone()).await;
    let (status, body) = apply(st, &sesi, "../../etc/passwd").await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");
}

#[tokio::test]
async fn apply_dua_kali_berturut_turut_tetap_berhasil() {
    let (_dir, st) = state("dua-kali").await;
    let sesi = login(st.clone()).await;
    let bytes = std::fs::read(fixture("warnet_legacy.db")).unwrap();
    // Data induk + anak wajib terhapus tanpa melanggar FK (kasus DB produksi berisi).
    sqlx::raw_sql(
        "INSERT INTO grup (id, nama, aktif) VALUES (900, 'Lama', 1);\
         INSERT INTO pc (id, kode, grup_id) VALUES (900, 'PC-LAMA', 900);",
    )
    .execute(&st.pool)
    .await
    .unwrap();
    for putaran in 1..=2 {
        let (status, body) = preview(st.clone(), &sesi, &bytes).await;
        assert_eq!(status, StatusCode::OK, "pratinjau {putaran}: {body}");
        let token = body["token"].as_str().unwrap().to_string();
        let (status, body) = apply(st.clone(), &sesi, &token).await;
        assert_eq!(status, StatusCode::OK, "terapkan {putaran}: {body}");
    }
}
