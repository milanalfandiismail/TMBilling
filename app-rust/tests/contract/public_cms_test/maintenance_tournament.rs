use super::*;

#[tokio::test]
async fn maintenance_dan_arsip() {
    let (_dir, st) = state("maint").await;
    let (cookie, csrf) = admin(st.clone()).await;
    sqlx::query("INSERT INTO grup (nama, warna, keterangan, aktif, dibuat_pada) VALUES ('reguler', '#888888', '', 1, '2026-01-01 00:00:00')")
        .execute(&st.pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif, is_admin_mode, pos_x, pos_y) VALUES ('PC-01','PC 01','192.168.1.10','AA:BB:CC:DD:EE:01',1,1,0,-1,-1)")
        .execute(&st.pool)
        .await
        .unwrap();

    let tiket = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/maintenance/create",
        &cookie,
        Some(&csrf),
        Some(json!({"pc_id": 1, "kategori": "HARDWARE", "prioritas": "TINGGI", "judul": "Mouse rusak"})),
    )
    .await;
    assert_eq!(tiket.status, StatusCode::CREATED, "{}", tiket.body);

    let daftar = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/maintenance/list",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(daftar.status, StatusCode::OK, "{}", daftar.body);
    assert_eq!(daftar.json()["tickets"].as_array().unwrap().len(), 1);

    let status = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/maintenance/1/status",
        &cookie,
        Some(&csrf),
        Some(json!({"status": "SELESAI", "biaya": 25000})),
    )
    .await;
    assert_eq!(status.status, StatusCode::OK, "{}", status.body);

    let arsip = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/arsip/",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(arsip.status, StatusCode::OK, "{}", arsip.body);
    assert!(arsip.json()["data"]["pc"].is_array());
}

#[tokio::test]
async fn tournament_bracket_dan_skor() {
    let (_dir, st) = state("turn").await;
    let (cookie, csrf) = admin(st.clone()).await;

    let buat = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/tournament",
        &cookie,
        Some(&csrf),
        Some(
            json!({"nama": "Turnamen Uji", "tipe_jalur": "playoff", "bo_format": 3,
                    "teams": ["Alpha", "Bravo"]}),
        ),
    )
    .await;
    assert_eq!(buat.status, StatusCode::CREATED, "{}", buat.body);

    let satu_tim = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/tournament",
        &cookie,
        Some(&csrf),
        Some(json!({"nama": "Kurang Tim", "tipe_jalur": "playoff", "teams": ["Sendiri"]})),
    )
    .await;
    assert_eq!(satu_tim.status, StatusCode::BAD_REQUEST);

    let daftar = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/tournament/",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(daftar.status, StatusCode::OK, "{}", daftar.body);
    assert_eq!(daftar.json()["tournaments"].as_array().unwrap().len(), 1);
}
