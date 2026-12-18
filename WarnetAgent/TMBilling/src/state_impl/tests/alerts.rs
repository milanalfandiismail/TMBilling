use super::*;

#[test]
fn warning_plays_once_per_threshold() {
    let mut f = AlertFlags::default();
    assert_eq!(f.update(900), Some(Alert::Min15));
    assert_eq!(f.update(899), None);
    assert_eq!(f.update(901), None);
    f.update(600);
    assert_eq!(f.update(300), Some(Alert::Min5));
    assert_eq!(f.update(299), None);
    assert_eq!(f.update(60), Some(Alert::Min1));
    assert_eq!(f.update(59), None);
}

#[test]
fn top_up_reopens_the_warning() {
    let mut f = AlertFlags::default();
    assert_eq!(f.update(960), None, "di atas 15 menit belum ada peringatan");
    assert_eq!(f.update(900), Some(Alert::Min15));
    assert_eq!(
        f.update(960),
        None,
        "naik ke atas 15 menit hanya membuka flag"
    );
    assert_eq!(
        f.update(900),
        Some(Alert::Min15),
        "setelah top-up peringatan boleh berbunyi lagi"
    );
    assert_eq!(f.update(300), Some(Alert::Min5));
}

#[test]
fn poll_does_not_rewind_the_clock() {
    assert_eq!(
        sync_remaining(940, 960),
        940,
        "selisih satu menit bulat diabaikan"
    );
    assert_eq!(
        sync_remaining(940, 900),
        940,
        "server tertinggal tidak memundurkan jam"
    );
    assert_eq!(sync_remaining(840, 960), 960, "top-up 2 menit diterima");
    assert_eq!(
        sync_remaining(840, 600),
        600,
        "sesi dipotong 4 menit diterima"
    );
    assert_eq!(sync_remaining(0, 900), 900, "sesi baru diterima");
}

#[test]
fn autolock_fires_once_when_time_runs_out() {
    assert!(should_autolock(0, true));
    assert!(should_autolock(0, true), "layar AFK pun tetap logout");
    assert!(!should_autolock(0, false));
    assert!(!should_autolock(5, true));
}

#[test]
fn shutdown_arms_once_and_cancels_with_session() {
    assert_eq!(arm_shutdown(None, Some(180), false), Some(180));
    assert_eq!(
        arm_shutdown(Some(120), Some(180), false),
        Some(120),
        "poll tidak me-reset timer"
    );
    assert_eq!(
        arm_shutdown(Some(120), Some(180), true),
        None,
        "sesi aktif membatalkan shutdown"
    );
    assert_eq!(arm_shutdown(Some(120), Some(0), false), None);
    assert_eq!(arm_shutdown(Some(120), None, false), None);
}

#[test]
fn idle_status_starts_the_shutdown_countdown() {
    let mut app = TmApp::default();
    let mut st = status("kosong", None);
    st.shutdown_timer = Some(180);
    app.reduce(AppEvent::Status(st.clone()));
    assert_eq!(app.shutdown_secs, Some(180));
    app.reduce(AppEvent::Status(st));
    assert_eq!(
        app.shutdown_secs,
        Some(180),
        "poll berikutnya tidak me-reset"
    );
}
