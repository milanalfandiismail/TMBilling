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
