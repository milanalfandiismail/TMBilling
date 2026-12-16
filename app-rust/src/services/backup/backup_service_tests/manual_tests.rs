use super::*;
use std::net::TcpListener;

#[tokio::test]
async fn start_manual_menolak_duplikat_dengan_409_dan_status_konsisten() {
    let (_dir, st) = test_state("manual_409").await;

    assert_eq!(status(&st)["status"], "idle");

    {
        let mut guard = st.backup_status.lock().unwrap_or_else(|e| e.into_inner());
        guard.running = true;
        guard.status = "running".to_string();
        guard.message = "Backup sedang berjalan...".to_string();
    }

    let err = start_manual(st.clone()).unwrap_err();
    assert_eq!(err.0, 409);
    assert_eq!(status(&st)["status"], "running");

    {
        let mut guard = st.backup_status.lock().unwrap_or_else(|e| e.into_inner());
        guard.running = false;
        guard.status = "completed".to_string();
        guard.filename = Some("manual_backup_test.zip".to_string());
    }
    assert_eq!(status(&st)["status"], "completed");
    assert_eq!(status(&st)["filename"], "manual_backup_test.zip");
}

#[tokio::test]
async fn list_dan_latest_age_hours_membedakan_manual_dan_otomatis() {
    let (_dir, st) = test_state("list_age").await;
    let bdir = dir(&st);

    fs::write(bdir.join("ignore.txt"), b"bukan zip").unwrap();
    fs::write(bdir.join("manual_backup_20260102_000000.zip"), b"12345").unwrap();

    let daftar_awal = list(&st);
    assert_eq!(daftar_awal.len(), 1);
    assert_eq!(
        daftar_awal[0]["filename"],
        "manual_backup_20260102_000000.zip"
    );
    assert_eq!(daftar_awal[0]["is_manual"], true);
    assert!(
        latest_age_hours(&st).is_none(),
        "backup manual tidak boleh dihitung sebagai backup otomatis terjadwal"
    );

    fs::write(bdir.join("backup_20260101_000000.zip"), b"123456789").unwrap();
    let daftar = list(&st);
    assert_eq!(daftar.len(), 2);
    assert_eq!(daftar[0]["filename"], "manual_backup_20260102_000000.zip");
    assert_eq!(daftar[1]["filename"], "backup_20260101_000000.zip");
    assert_eq!(daftar[1]["is_manual"], false);
    assert_eq!(daftar[1]["size"], 9);

    let usia = latest_age_hours(&st).unwrap();
    assert!((0.0..1.0).contains(&usia));
}

#[test]
fn provider_name_dan_reachable_validasi_target() {
    assert_eq!(provider_name("webhook"), Some("Discord Webhook"));
    assert_eq!(provider_name("webdav"), Some("WebDAV"));
    assert_eq!(provider_name("gdrive"), Some("Google Drive"));
    assert_eq!(provider_name("nas"), Some("NAS"));
    assert_eq!(provider_name("s3"), None);

    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    assert!(reachable(&format!("http://127.0.0.1:{port}/webdav")));
    drop(listener);

    assert!(!reachable("http://127.0.0.1:1/webdav"));
    assert!(!reachable("invalid host name:::"));
    assert!(!reachable("http://example.invalid"));
}

#[test]
fn auto_status_menahan_retry_selama_backoff_dan_terbuka_setelahnya() {
    let mut s = AutoStatus::default();
    let now = chrono::Utc::now();
    assert!(s.can_attempt(now));

    s.start_attempt(now);
    s.finish(Some("jaringan mati".into()));
    assert!(!s.can_attempt(now + chrono::Duration::seconds(599)));
    assert!(s.can_attempt(now + chrono::Duration::seconds(600)));

    let v = s.json(now + chrono::Duration::seconds(60));
    assert_eq!(v["last_error"], "jaringan mati");
    assert_eq!(v["next_retry_in_secs"], 540);

    s.start_attempt(now);
    s.finish(None);
    let v = s.json(now);
    assert!(v["last_error"].is_null());
    assert!(v["next_retry_in_secs"].is_null());
}
