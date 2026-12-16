use super::support::*;
use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn notes_siklus_hidup() {
    let (_dir, st) = state("notes").await;
    let (admin_cookie, admin_csrf) = admin(st.clone()).await;

    let buat = send(
        st.clone(),
        "POST",
        "/api/v1/kasir/notes",
        &admin_cookie,
        Some(&admin_csrf),
        Some(json!({"title": "Serah Terima", "content": "kas shift pagi"})),
    )
    .await;
    assert_eq!(buat.status, StatusCode::CREATED, "{}", buat.body);
    let filename = buat.json()["note"]["filename"]
        .as_str()
        .unwrap()
        .to_string();
    let enc = filename.replace(' ', "%20");
    assert_eq!(filename, "Serah Terima.txt");

    let simpan = send(
        st.clone(),
        "PUT",
        &format!("/api/v1/kasir/notes/{enc}"),
        &admin_cookie,
        Some(&admin_csrf),
        Some(json!({"content": "kas shift pagi, lanjut sore"})),
    )
    .await;
    assert_eq!(simpan.status, StatusCode::OK, "{}", simpan.body);

    let pin = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/notes/{enc}/pin"),
        &admin_cookie,
        Some(&admin_csrf),
        None,
    )
    .await;
    assert_eq!(pin.status, StatusCode::OK, "{}", pin.body);
    assert_eq!(pin.json()["result"]["is_pinned"], true);

    let daftar = send(
        st.clone(),
        "GET",
        "/api/v1/kasir/notes",
        &admin_cookie,
        None,
        None,
    )
    .await;
    assert_eq!(daftar.status, StatusCode::OK, "{}", daftar.body);
    assert_eq!(daftar.json()["notes"][0]["is_pinned"], true);

    let salinan = send(
        st.clone(),
        "POST",
        &format!("/api/v1/kasir/notes/{enc}/duplicate"),
        &admin_cookie,
        Some(&admin_csrf),
        None,
    )
    .await;
    assert_eq!(salinan.status, StatusCode::CREATED, "{}", salinan.body);
    let salinan_nama = salinan.json()["note"]["filename"]
        .as_str()
        .unwrap_or("")
        .to_string();
    assert!(
        salinan_nama.starts_with("Serah Terima") && salinan_nama.ends_with(".txt"),
        "{salinan_nama}"
    );

    let hapus = send(
        st.clone(),
        "DELETE",
        &format!("/api/v1/kasir/notes/{enc}"),
        &admin_cookie,
        Some(&admin_csrf),
        None,
    )
    .await;
    assert_eq!(hapus.status, StatusCode::OK, "{}", hapus.body);
    assert!(hapus.body.contains("berhasil dihapus"));
}
