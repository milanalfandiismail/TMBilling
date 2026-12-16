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
        // Mock games untuk pengujian launcher tanpa server (lengkap dengan poster lokal jika ada)
        let mock_items = [
            (1, "Valorant", "game", "FPS", "valorant.jpg"),
            (2, "Dota 2", "game", "MOBA", "dota2.jpg"),
            (3, "Counter-Strike 2", "game", "FPS", "cs2.jpg"),
            (4, "Point Blank", "game", "FPS", "pointblank.jpg"),
            (5, "Mobile Legends (PC)", "game", "MOBA", "mlbb.jpg"),
            (
                6,
                "PUBG: Battlegrounds",
                "game",
                "Battle Royale",
                "pubg.jpg",
            ),
            (7, "Apex Legends", "game", "Battle Royale", "apex.jpg"),
            (
                8,
                "Grand Theft Auto V",
                "game",
                "RPG / Open World",
                "gtav.jpg",
            ),
            (
                9,
                "Cyberpunk 2077",
                "game",
                "RPG / Open World",
                "cyberpunk.jpg",
            ),
            (
                10,
                "Elden Ring",
                "game",
                "RPG / Open World",
                "eldenring.jpg",
            ),
            (
                11,
                "Baldur's Gate 3",
                "game",
                "RPG / Open World",
                "baldursgate3.jpg",
            ),
            (12, "Rust", "game", "Survival", "rust.jpg"),
            (13, "Marvel's Spider-Man", "game", "Action", "spiderman.jpg"),
            (14, "Terraria", "game", "Casual & Party", "terraria.jpg"),
            (15, "EA SPORTS FC 24", "game", "Sport", "fc24.jpg"),
            (16, "Google Chrome", "aplikasi", "Browser", "chrome.jpg"),
            (17, "Discord", "aplikasi", "Chat", "discord.jpg"),
        ];
        app.games = mock_items
            .iter()
            .map(|(id, name, tipe, kat, icon)| {
                let url = format!("/static/uploads/games/{}", icon);
                let local_candidates = [
                    format!("app-rust/app/static/uploads/games/{}", icon),
                    format!("../../app-rust/app/static/uploads/games/{}", icon),
                ];
                for c in &local_candidates {
                    if let Ok(bytes) = std::fs::read(c) {
                        crate::poster_cache::store_poster(
                            &url,
                            gpui_kit::ImageFormat::Jpeg,
                            &bytes,
                        );
                        break;
                    }
                }
                crate::api::models::GameItem {
                    id: *id,
                    nama: (*name).into(),
                    tipe: Some((*tipe).into()),
                    kategori: Some((*kat).into()),
                    exe_path: Some("notepad.exe".into()),
                    argumen: None,
                    icon: Some((*icon).into()),
                    icon_url: Some(url),
                    aktif: Some(true),
                }
            })
            .collect();
    }
    app.start(cx);
    app
}
