use super::*;

#[test]
fn typing_goes_to_the_active_field() {
    let mut s = LoginState::default();
    s.type_char('b');
    s.focus_next();
    s.type_char('x');
    assert_eq!(s.username, "b");
    assert_eq!(s.password, "x");
    assert!(s.backspace());
    assert_eq!(s.masked_password(), "");
}

#[test]
fn submit_needs_both_fields() {
    let mut s = LoginState::default();
    assert!(!s.can_submit());
    s.username = " budi ".into();
    assert!(!s.can_submit());
    s.password = "rahasia".into();
    assert!(s.can_submit());
}
#[test]
fn emergency_credentials_match_hashes_only() {
    let user = crate::api::client::to_sha256_hash("AdminDarurat");
    let token = crate::api::client::to_sha256_hash("TokenDarurat");
    assert!(emergency_credentials_match(&user, &token, &user, &token));
    assert!(!emergency_credentials_match(&user, &token, "", ""));
    assert!(!emergency_credentials_match(&user, &token, &user, ""));
    assert!(!emergency_credentials_match(&user, &token, "lain", &token));
}
#[test]
fn caret_is_active_only_where_typing_is_possible() {
    let mut app = TmApp::default();
    assert!(app.caret_active(), "kiosk tanpa sesi selalu punya field");
    app.modal = Some(Modal::Menu);
    assert!(
        app.caret_active(),
        "menu di atas kiosk masih punya field login"
    );
    app.reduce(AppEvent::Status(status("aktif", Some(60))));
    assert!(!app.caret_active(), "overlay tanpa modal tidak punya field");
    app.modal = Some(Modal::AfkPin);
    assert!(app.caret_active());
    app.modal = Some(Modal::Admin);
    assert!(app.caret_active());
    app.modal = None;
    app.is_afk = true;
    assert!(app.caret_active());
}
#[test]
fn secrets_render_as_stars_only() {
    let app = TmApp {
        pin: "1234".into(),
        afk_input: "rahasia".into(),
        ..Default::default()
    };
    assert_eq!(app.pin_masked(), "****");
    assert_eq!(TmApp::mask_secret(&app.afk_input), "*******");
    assert_eq!(TmApp::mask_secret(""), "");
}
#[test]
fn shift_tab_walks_fields_backwards() {
    let mut login = LoginState::default();
    login.focus_prev();
    assert_eq!(login.field, LoginField::Password);
    login.focus_next();
    assert_eq!(login.field, LoginField::Username);
    login.admin_field = LoginField::Username;
    login.admin_focus_prev();
    assert_eq!(login.admin_field, LoginField::Password);
}
#[test]
fn shape_change_hides_but_tab_change_does_not() {
    assert!(hides_for_transition(true, false, false));
    assert!(hides_for_transition(false, true, false));
    assert!(!hides_for_transition(false, true, true));
    assert!(!hides_for_transition(false, false, false));
    assert!(shape_changed(None, true));
    assert!(shape_changed(Some((false, false, 0, false)), true));
    assert!(shape_changed(Some((true, false, 5, false)), false));
    assert!(!shape_changed(Some((true, false, 1, false)), true));
    assert!(!shape_changed(Some((true, true, 2, true)), true));
}
