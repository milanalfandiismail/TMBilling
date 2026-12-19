use super::*;

#[test]
fn expired_session_requests_kiosk_restore_and_keeps_shutdown_guard() {
    let mut app = TmApp::default();
    app.reduce(AppEvent::Status(status("aktif", Some(60))));
    let mut st = status("kosong", Some(0));
    st.shutdown_timer = Some(120);
    app.reduce(AppEvent::Status(st));
    assert!(app.session.is_none());
    assert!(app.restore_kiosk_pending);
    assert_eq!(app.shutdown_secs, Some(120));
}

#[test]
fn empty_status_without_session_does_not_request_restore() {
    let mut app = TmApp::default();
    app.reduce(AppEvent::Status(status("kosong", Some(0))));
    assert!(!app.restore_kiosk_pending);
}

#[test]
fn active_status_clears_restore_request() {
    let mut app = TmApp::default();
    app.reduce(AppEvent::Status(status("aktif", Some(60))));
    app.reduce(AppEvent::Status(status("kosong", Some(0))));
    assert!(app.restore_kiosk_pending);
    app.reduce(AppEvent::Status(status("aktif", Some(60))));
    assert!(!app.restore_kiosk_pending);
}