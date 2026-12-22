use super::*;

#[test]
fn overlay_modals_are_held_before_paint() {
    assert!(hold_fullscreen_modal(View::Overlay, Modal::QrisFull));
    assert!(hold_fullscreen_modal(View::Overlay, Modal::Logout));
    assert!(hold_fullscreen_modal(View::Overlay, Modal::AfkPin));
    assert!(!hold_fullscreen_modal(View::Kiosk, Modal::QrisFull));
}

#[test]
fn session_end_clears_the_hold() {
    let mut app = TmApp {
        modal_hold: true,
        ..TmApp::default()
    };
    app.end_session();
    assert!(
        !app.modal_hold,
        "layar tidak boleh tetap hitam setelah sesi habis"
    );
}

#[test]
fn failed_admin_login_keeps_the_modal() {
    let mut app = TmApp {
        modal: Some(Modal::Admin),
        ..TmApp::default()
    };
    app.apply_login_result(false, Some("Username atau password salah"));
    assert_eq!(app.modal, Some(Modal::Admin));
    assert_eq!(
        app.login.error.as_deref(),
        Some("Username atau password salah")
    );
    assert!(!app.auth_busy);
}

#[test]
fn empty_status_clears_the_session() {
    let mut app = TmApp::default();
    app.reduce(AppEvent::Status(status("aktif", Some(60))));
    assert!(app.session.is_some());
    app.reduce(AppEvent::Status(status("kosong", Some(0))));
    assert!(app.session.is_none());
    assert_eq!(app.remaining_secs, 0);
}

#[test]
fn active_status_ignores_shutdown_timer() {
    let mut app = TmApp::default();
    let mut st = status("aktif", Some(120));
    st.is_member = Some(true);
    st.shutdown_timer = Some(600);
    app.reduce(AppEvent::Status(st));
    assert!(app.session.unwrap().is_member);
    assert_eq!(app.remaining_secs, 120 * 60);
    assert_eq!(app.shutdown_secs, None);
}

#[test]
fn zero_shutdown_timer_means_no_countdown() {
    let mut app = TmApp::default();
    let mut st = status("aktif", Some(10));
    st.shutdown_timer = Some(0);
    app.reduce(AppEvent::Status(st));
    assert_eq!(app.shutdown_secs, None);
}

#[test]
fn system_status_is_emergency() {
    let mut app = TmApp::default();
    let mut st = status("system", Some(999999));
    st.nama = Some("SYSTEM".into());
    app.reduce(AppEvent::Status(st));
    assert!(app.session.unwrap().is_emergency);
}

#[test]
fn admin_status_has_no_countdown() {
    let mut app = TmApp::default();
    app.reduce(AppEvent::Status(status("admin", None)));
    assert!(app.session.is_some());
    assert_eq!(app.remaining_secs, 999_999);
}
#[test]
fn admin_session_opens_overlay_immediately() {
    let mut app = TmApp {
        pc_kode: "PC-01".into(),
        ..Default::default()
    };
    app.enter_admin_session("Kasir Satu", "ADMIN", false);
    assert_eq!(app.view, View::Overlay);
    assert_eq!(app.session.unwrap().nama, "Kasir Satu");
    assert_eq!(app.remaining_secs, 999_999);
}

#[test]
fn every_modal_is_dropped_when_the_session_ends() {
    for modal in [
        Modal::Member,
        Modal::Menu,
        Modal::Detail(0),
        Modal::QrisFull,
        Modal::AfkPin,
        Modal::Logout,
        Modal::Admin,
    ] {
        let mut app = TmApp::default();
        app.reduce(AppEvent::Status(status("aktif", Some(60))));
        app.modal = Some(modal);
        app.pin = "1234".into();
        app.is_afk = true;
        app.reduce(AppEvent::Status(status("kosong", Some(0))));
        assert!(app.session.is_none());
        assert!(app.modal.is_none(), "modal {modal:?} tertinggal");
        assert!(app.pin.is_empty());
        assert!(!app.is_afk);
    }
}
#[test]
fn session_end_clears_every_input() {
    let mut app = TmApp::default();
    app.reduce(AppEvent::Status(status("aktif", Some(60))));
    app.login.username = "budi".into();
    app.login.password = "rahasia123".into();
    app.login.field = LoginField::Password;
    app.login.admin_user = "kasir".into();
    app.login.admin_pass = "rahasia123".into();
    app.login.admin_field = LoginField::Password;
    app.login.error = Some("gagal".into());
    app.login.busy = true;
    app.reduce(AppEvent::Status(status("kosong", Some(0))));
    assert_eq!(app.login.field, LoginField::Username);
    assert_eq!(app.login.admin_field, LoginField::Username);
    assert!(app.login.username.is_empty());
    assert!(app.login.password.is_empty());
    assert!(app.login.admin_user.is_empty());
    assert!(app.login.admin_pass.is_empty());
    assert!(app.login.error.is_none());
    assert!(!app.login.busy);
}
#[test]
fn guest_status_clears_previous_member() {
    let mut app = TmApp {
        member_json: Some(serde_json::json!({ "username": "budi" })),
        ..Default::default()
    };
    app.reduce(AppEvent::Status(StatusResponse {
        status: "aktif".into(),
        is_member: Some(false),
        ..Default::default()
    }));
    assert!(app.member_json.is_none());
}
#[test]
fn end_session_clears_member() {
    let mut app = TmApp {
        member_json: Some(serde_json::json!({ "username": "budi" })),
        ..Default::default()
    };
    app.end_session();
    assert!(app.member_json.is_none());
}
#[test]
fn member_field_prefers_display_key() {
    let app = TmApp {
        member_json: Some(serde_json::json!({
            "kadaluarsa_pada_display": "01 Des 2026",
            "kadaluarsa_pada": "2026-12-01 10:00:00"
        })),
        ..Default::default()
    };
    assert_eq!(
        app.member_field("kadaluarsa_pada").as_deref(),
        Some("01 Des 2026")
    );
    assert_eq!(app.member_field("no_hp"), None);
}
