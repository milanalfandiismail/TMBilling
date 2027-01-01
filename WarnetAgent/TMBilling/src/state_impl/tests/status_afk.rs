use super::*;

#[test]
fn server_clock_is_shown_verbatim() {
    let mut app = TmApp::default();
    let mut st = status("aktif", Some(5));
    st.mulai = Some("17:10".into());
    app.apply_status_for_test(st);
    assert_eq!(app.started_at.as_deref(), Some("17:10"));
}
#[test]
fn server_minutes_become_seconds() {
    let mut app = TmApp::default();
    app.apply_status_for_test(status("aktif", Some(90)));
    assert_eq!(app.remaining_secs, 90 * 60);
}

#[test]
fn exact_seconds_beat_rounded_minutes() {
    let mut app = TmApp::default();
    let mut st = status("aktif", Some(543));
    st.sisa_detik = Some(32570);
    app.reduce(AppEvent::Status(st));
    assert_eq!(app.remaining_secs, 32570);
    assert_eq!(human_time(app.remaining_secs), "9 jam 3 menit");
}

#[test]
fn old_server_without_seconds_still_works() {
    let mut app = TmApp::default();
    app.reduce(AppEvent::Status(status("aktif", Some(90))));
    assert_eq!(app.remaining_secs, 90 * 60);
}

#[test]
fn afk_response_locks_and_unlocks_the_screen() {
    let mut app = TmApp::default();
    let mut st = status("aktif", Some(30));
    st.is_afk = Some(true);
    app.reduce(AppEvent::Status(st));
    assert!(app.is_afk);
    assert_eq!(app.session.as_ref().map(|s| s.nama.as_str()), Some("budi"));
    let mut st = status("aktif", Some(30));
    st.is_afk = Some(false);
    app.reduce(AppEvent::Status(st));
    assert!(!app.is_afk);
    assert!(app.afk_input.is_empty());
}

#[test]
fn stale_false_status_does_not_unlock_fresh_local_lock() {
    let mut app = TmApp {
        session: Some(Session::default()),
        is_afk: true,
        afk_pending: true,
        ..Default::default()
    };
    app.sync_afk(false);
    assert!(app.is_afk, "status basi tidak boleh membuka kunci");
    app.sync_afk(true);
    assert!(app.is_afk && !app.afk_pending);
    app.sync_afk(false);
    assert!(!app.is_afk);
}

#[test]
fn afk_input_is_bounded_and_cleared_on_unlock() {
    let mut app = TmApp::default();
    for _ in 0..80 {
        app.afk_type_char('7');
    }
    assert_eq!(app.afk_input.chars().count(), 64);
    assert!(app.afk_backspace());
    app.afk_error = Some("salah".into());
    app.sync_afk(false);
    assert!(app.afk_error.is_none());
}

#[test]
fn closed_session_drops_afk_state() {
    let mut app = TmApp {
        is_afk: true,
        afk_pending: true,
        ..Default::default()
    };
    app.reduce(AppEvent::Status(status("kosong", Some(0))));
    assert!(!app.is_afk && !app.afk_pending);
}

#[test]
fn view_does_not_change_until_status_says_aktif() {
    let mut app = TmApp {
        login_pending: true,
        ..TmApp::default()
    };
    app.apply_status_for_test(status("kosong", None));
    assert_eq!(app.view, View::Kiosk);
    assert!(
        app.login_pending,
        "kosong right after login must not clear the pending flag"
    );
}
