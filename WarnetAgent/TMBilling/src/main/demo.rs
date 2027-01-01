use gpui_kit::Context;

use super::options::env_modal;
use crate::state;

pub(super) fn build_app(cx: &mut Context<state::TmApp>, overlay: bool) -> state::TmApp {
    let mut app = state::TmApp::default();
    // shortcut: sesi palsu untuk menilai tampilan overlay sebelum server hidup
    if !overlay {
        app.modal = match env_modal() {
            Some(m @ (state::Modal::Admin | state::Modal::Power(_))) => Some(m),
            _ => None,
        };
    }
    // shortcut: hook screenshot untuk banner galat login (tanpa server)
    if let Ok(kind) = std::env::var("TM_LOGIN_ERROR") {
        app.login.error = Some(match kind.as_str() {
            "auth" => state::login_error(401, Some("Username atau password salah")),
            "saldo" => state::login_error(400, Some("Waktu habis")),
            _ => state::login_error(0, None),
        });
    }
    if overlay {
        app.demo_overlay = true;
        app.view = state::View::Overlay;
        app.modal = env_modal();
        app.overlay_tab = std::env::var("TM_OVERLAY_TAB")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(0);
        app.session = Some(state::Session {
            nama: "budi".into(),
            grup: "REGULAR".into(),
            pc_kode: "PC-12".into(),
            is_member: true,
            is_emergency: false,
        });
        app.remaining_secs = 5078;
        app.started_at = Some("20:12".into());
        app.member_json = Some(serde_json::json!({
            "username": "budi",
            "nama_lengkap": "Budi Santoso",
            "email": "budi@warnet.id",
            "no_hp": "0812-3456-7890",
            "kadaluarsa_pada_display": "22/12/2026 20:12 WITA",
            "dibuat_pada_display": "22/12/2026 20:12 WITA",
        }));
    }
    app.start(cx);
    app
}
