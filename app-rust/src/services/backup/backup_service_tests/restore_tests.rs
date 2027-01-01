use super::*;

#[tokio::test]
async fn restore_live_menolak_arsip_tidak_valid_tanpa_menghapus_data_aktif() {
    let (dir, st) = test_state("restore_invalid").await;

    sqlx::query("INSERT INTO menu_item (nama, harga, stok, is_active) VALUES (?, 5000, 10, 1)")
        .bind("MENU-UTUH")
        .execute(&st.pool)
        .await
        .unwrap();

    let foreign_db = dir.0.join("asing.db");
    let pool = crate::db::open(&foreign_db).await.unwrap();
    sqlx::raw_sql("CREATE TABLE asing (id INTEGER PRIMARY KEY);")
        .execute(&pool)
        .await
        .unwrap();
    pool.close().await;

    let bad_zip = dir.0.join("bad_backup.zip");
    write_zip_entries(&bad_zip, &[("warnet.db", &fs::read(&foreign_db).unwrap())]);

    let err = restore_live(&st, &bad_zip).await.unwrap_err();
    assert!(
        err.to_string()
            .contains("Arsip bukan database TMBilling yang valid"),
        "error tak terduga: {err}"
    );

    let pre_restore_count = fs::read_dir(&st.cfg.backup_dir)
        .unwrap()
        .flatten()
        .filter(|e| e.file_name().to_string_lossy().starts_with("pre_restore_"))
        .count();
    assert_eq!(
        pre_restore_count, 0,
        "safety backup tidak boleh dibuat sebelum schema lolos validasi"
    );

    let ada: Option<(i64,)> = sqlx::query_as("SELECT id FROM menu_item WHERE nama=?")
        .bind("MENU-UTUH")
        .fetch_optional(&st.pool)
        .await
        .unwrap();
    assert!(
        ada.is_some(),
        "data aktif harus tetap utuh saat restore gagal"
    );
}

#[tokio::test]
async fn restore_live_mengembalikan_snapshot_dan_membuat_safety_backup() {
    let (_dir, st) = test_state("restore_ok").await;

    sqlx::query("INSERT INTO menu_item (nama, harga, stok, is_active) VALUES (?, 8000, 5, 1)")
        .bind("Menu-Asli")
        .execute(&st.pool)
        .await
        .unwrap();

    let created = create(&st, false).await.unwrap();
    assert!(created.nama.starts_with("backup_"));
    assert!(!st.cfg.root.join("instance").join("backup_tmp.db").exists());
    let arsip = dir(&st).join(&created.nama);

    sqlx::query("DELETE FROM menu_item WHERE nama=?")
        .bind("Menu-Asli")
        .execute(&st.pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO menu_item (nama, harga, stok, is_active) VALUES (?, 15000, 1, 1)")
        .bind("Menu-Sesudah-Backup")
        .execute(&st.pool)
        .await
        .unwrap();

    let hasil = restore_live(&st, &arsip).await.unwrap();
    let safety_name = hasil["safety_backup"].as_str().unwrap();
    assert!(safety_name.starts_with("pre_restore_"));
    assert!(dir(&st).join(safety_name).exists());

    let item_asli: Option<(i64,)> = sqlx::query_as("SELECT id FROM menu_item WHERE nama=?")
        .bind("Menu-Asli")
        .fetch_optional(&st.pool)
        .await
        .unwrap();
    let item_sesudah: Option<(i64,)> = sqlx::query_as("SELECT id FROM menu_item WHERE nama=?")
        .bind("Menu-Sesudah-Backup")
        .fetch_optional(&st.pool)
        .await
        .unwrap();
    assert!(item_asli.is_some(), "data sebelum backup harus pulih");
    assert!(
        item_sesudah.is_none(),
        "perubahan sesudah backup harus tergantikan"
    );
}
