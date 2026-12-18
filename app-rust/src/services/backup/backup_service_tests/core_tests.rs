use super::*;

#[tokio::test]
async fn snapshot_zip_dan_unzip_roundtrip_menjaga_isi_db() {
    let (dir, st) = test_state("roundtrip").await;
    let snap1 = dir.0.join("snap.db");
    fs::write(&snap1, b"sampah-lama").unwrap();

    snapshot(&st.pool, &snap1).await.unwrap();
    assert!(snap1.exists());

    let zip_path = dir.0.join("arsip.zip");
    zip_db(&snap1, &zip_path).unwrap();

    let unpacked = dir.0.join("unpacked.db");
    unzip_db(&zip_path, &unpacked).unwrap();
    inspect_schema(&unpacked).await.unwrap();
}

#[test]
fn unzip_db_menolak_arsip_tanpa_db_dan_menerima_db_bersarang() {
    let dir = TempDir::new("unzip_edge");

    let no_db = dir.0.join("tanpa_db.zip");
    write_zip_entries(&no_db, &[("readme.txt", b"bukan db")]);
    let err = unzip_db(&no_db, &dir.0.join("out1.db")).unwrap_err();
    assert!(
        err.to_string()
            .contains("Arsip tidak berisi database TMBilling"),
        "error tak terduga: {err}"
    );

    let corrupt = dir.0.join("rusak.zip");
    fs::write(&corrupt, b"not-a-zip-archive").unwrap();
    assert!(unzip_db(&corrupt, &dir.0.join("out2.db")).is_err());

    let nested = dir.0.join("bersarang.zip");
    write_zip_entries(
        &nested,
        &[("notes.txt", b"meta"), ("nested/custom.db", b"isi-db-uji")],
    );
    let out = dir.0.join("out3.db");
    unzip_db(&nested, &out).unwrap();
    assert_eq!(fs::read(&out).unwrap(), b"isi-db-uji");
}

#[tokio::test]
async fn inspect_schema_menolak_db_asing_dan_file_korup() {
    let dir = TempDir::new("inspect");

    let garbage = dir.0.join("garbage.db");
    fs::write(&garbage, b"bukan sqlite sama sekali").unwrap();
    assert!(inspect_schema(&garbage).await.is_err());

    let foreign = dir.0.join("foreign.db");
    let pool = crate::db::open(&foreign).await.unwrap();
    sqlx::raw_sql(
        "CREATE TABLE grup (id INTEGER PRIMARY KEY);
         CREATE TABLE pc (id INTEGER PRIMARY KEY);
         CREATE TABLE sesi (id INTEGER PRIMARY KEY);",
    )
    .execute(&pool)
    .await
    .unwrap();
    pool.close().await;

    let err = inspect_schema(&foreign).await.unwrap_err();
    assert!(
        err.to_string()
            .contains("Arsip bukan database TMBilling yang valid"),
        "error tak terduga: {err}"
    );
}

#[tokio::test]
async fn salin_tabel_mengisi_kolom_wajib_baru_dan_menjaga_fk_serta_detach() {
    let dir = TempDir::new("salin");
    let target_path = dir.0.join("target.db");
    let source_path = dir.0.join("source.db");

    let target = crate::db::open(&target_path).await.unwrap();
    sqlx::raw_sql(
        "CREATE TABLE induk (id INTEGER PRIMARY KEY, nama TEXT NOT NULL);
         CREATE TABLE anak (
             id INTEGER PRIMARY KEY,
             induk_id INTEGER NOT NULL REFERENCES induk(id),
             label TEXT NOT NULL,
             is_aktif INTEGER NOT NULL,
             catatan TEXT NOT NULL
         );
         CREATE TABLE khusus_target (id INTEGER PRIMARY KEY, info TEXT NOT NULL);
         INSERT INTO induk (id, nama) VALUES (99, 'lama');
         INSERT INTO anak (id, induk_id, label, is_aktif, catatan) VALUES (99, 99, 'lama', 1, 'lama');",
    )
    .execute(&target)
    .await
    .unwrap();

    let source = crate::db::open(&source_path).await.unwrap();
    sqlx::raw_sql(
        "CREATE TABLE induk (id INTEGER PRIMARY KEY, nama TEXT NOT NULL);
         CREATE TABLE anak (
             id INTEGER PRIMARY KEY,
             induk_id INTEGER NOT NULL,
             label TEXT NOT NULL,
             kolom_usang TEXT
         );
         CREATE TABLE hanya_di_sumber (id INTEGER PRIMARY KEY);
         INSERT INTO induk (id, nama) VALUES (1, 'baru');
         INSERT INTO anak (id, induk_id, label, kolom_usang) VALUES (10, 1, 'sesi-1', 'x');",
    )
    .execute(&source)
    .await
    .unwrap();
    source.close().await;

    salin_tabel(&target, &source_path).await.unwrap();

    let induk_rows: Vec<(i64, String)> = sqlx::query_as("SELECT id, nama FROM induk ORDER BY id")
        .fetch_all(&target)
        .await
        .unwrap();
    assert_eq!(induk_rows, vec![(1, "baru".to_string())]);

    let anak_rows: Vec<(i64, i64, String, i64, String)> =
        sqlx::query_as("SELECT id, induk_id, label, is_aktif, catatan FROM anak ORDER BY id")
            .fetch_all(&target)
            .await
            .unwrap();
    assert_eq!(
        anak_rows,
        vec![(10, 1, "sesi-1".to_string(), 0, String::new())]
    );

    let mut conn = target.acquire().await.unwrap();
    let fk: (i64,) = sqlx::query_as("PRAGMA foreign_keys")
        .fetch_one(&mut *conn)
        .await
        .unwrap();
    assert_eq!(
        fk.0, 1,
        "foreign_keys wajib aktif kembali sesudah salin_tabel"
    );

    let dbs: Vec<(i64, String, String)> = sqlx::query_as("PRAGMA database_list")
        .fetch_all(&mut *conn)
        .await
        .unwrap();
    assert!(
        dbs.iter().all(|(_, name, _)| name != "r"),
        "database sementara r wajib sudah di-DETACH: {dbs:?}"
    );
}
