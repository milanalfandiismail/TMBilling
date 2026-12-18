use super::*;

#[tokio::test]
async fn dashboard_dan_tv_publik() {
    let (_dir, st) = state("dash").await;
    let (cookie, _csrf) = admin(st.clone()).await;
    sqlx::query("INSERT INTO grup (nama, warna, keterangan, aktif, dibuat_pada) VALUES ('reguler', '#888888', '', 1, '2026-01-01 00:00:00')")
        .execute(&st.pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif, is_admin_mode, pos_x, pos_y) VALUES ('PC-01','PC 01','192.168.1.10','AA:BB:CC:DD:EE:01',1,1,0,-1,-1)")
        .execute(&st.pool)
        .await
        .unwrap();

    let kartu = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/dashboard/pc",
        &cookie,
        None,
        None,
    )
    .await;
    assert_eq!(kartu.status, StatusCode::OK, "{}", kartu.body);
    assert_eq!(kartu.json()["pc_list"].as_array().unwrap().len(), 1);
    assert!(kartu.json()["by_grup"]["reguler"].is_array());

    let tv = send(st.clone(), "GET", "/api/v1/public/tv/data", "", None, None).await;
    assert_eq!(tv.status, StatusCode::OK, "{}", tv.body);
    assert_eq!(tv.json()["data"]["occupancy"]["total_pc"], 1);
}

#[tokio::test]
async fn halaman_publik_render_200_tanpa_emoji() {
    let (_dir, st) = state("pub_pages").await;
    for path in [
        "/",
        "/livepc",
        "/paket",
        "/spesifikasi",
        "/games",
        "/tv",
        "/tv/static",
        "/member/login",
    ] {
        let res = send(st.clone(), "GET", path, "", None, None).await;
        assert_eq!(res.status, StatusCode::OK, "path={path}");
        assert!(
            !res.body.contains("Render gagal"),
            "template gagal dirender pada {path}: {}",
            res.body
        );
        assert!(
            res.body.contains("<!DOCTYPE html") || res.body.contains("<html"),
            "respons bukan HTML valid pada {path}"
        );
        for emoji in ["💡", "🎮", "💻", "📢"] {
            assert!(
                !res.body.contains(emoji),
                "masih ada emoji {emoji} di {path}"
            );
        }
    }
}

#[tokio::test]
async fn perubahan_timezone_tercermin_di_tv_dan_halaman_publik() {
    let (_dir, st) = state("pub_tz").await;
    let (cookie, csrf) = admin(st.clone()).await;

    let set_tz = send(
        st.clone(),
        "PUT",
        "/api/v1/kasir/settings/timezone",
        &cookie,
        Some(&csrf),
        Some(json!({"value": "Asia/Jakarta"})),
    )
    .await;
    assert_eq!(set_tz.status, StatusCode::OK, "{}", set_tz.body);

    let tv = send(st.clone(), "GET", "/api/v1/public/tv/data", "", None, None).await;
    assert_eq!(tv.status, StatusCode::OK, "{}", tv.body);
    assert_eq!(tv.json()["data"]["settings"]["timezone_abbr"], "WIB");
}
