#[test]
fn html_text_is_extracted_without_tags() {
    let html = "<p>Dilarang <b>membawa</b> makanan</p><ul><li>Satu</li><li>Dua</li></ul>";
    let text = crate::ui::html::text_of(html);
    assert!(text.contains("Dilarang membawa makanan"));
    assert!(text.contains("Satu"));
    assert!(!text.contains('<'));
}

#[test]
fn html_colors_are_parsed() {
    assert_eq!(
        crate::ui::html::parse_color("#34d399"),
        Some(crate::theme::c(0x34D399))
    );
    assert_eq!(
        crate::ui::html::parse_color("rgb(255, 0, 0)"),
        Some(crate::theme::c(0xFF0000))
    );
    assert_eq!(crate::ui::html::parse_color("inherit"), None);
}

#[test]
fn human_time_matches_tauri_format() {
    assert_eq!(crate::state::human_time(5400), "1 jam 30 menit");
    assert_eq!(crate::state::human_time(1800), "30 menit");
    assert_eq!(crate::state::human_time(3600), "1 jam");
    assert_eq!(crate::state::human_time(59), "1 menit");
    assert_eq!(crate::state::human_time(0), "Sesi Berakhir");
    assert_eq!(crate::state::human_time(-5), "Sesi Berakhir");
}

#[test]
fn shutdown_counts_down_and_fires_at_zero() {
    use crate::state::ShutdownTick;
    assert_eq!(
        crate::state::tick_shutdown(Some(2)),
        ShutdownTick::Counting(1)
    );
    assert_eq!(crate::state::tick_shutdown(Some(1)), ShutdownTick::Fire);
    assert_eq!(crate::state::tick_shutdown(None), ShutdownTick::Idle);
}

#[test]
fn remaining_ticks_to_zero() {
    assert_eq!(crate::state::tick_remaining(5), 4);
    assert_eq!(crate::state::tick_remaining(0), 0);
}

#[test]
fn quick_tools_launch_windows_applets() {
    use crate::ui::overlay::ToolId;
    assert_eq!(
        crate::ui::overlay::tool_command(ToolId::Volume),
        Some(("sndvol.exe", &[][..]))
    );
    assert_eq!(
        crate::ui::overlay::tool_command(ToolId::Mouse),
        Some(("control.exe", &["main.cpl"][..]))
    );
    assert_eq!(
        crate::ui::overlay::tool_command(ToolId::Keyboard),
        Some(("control.exe", &["keyboard"][..]))
    );
    assert_eq!(crate::ui::overlay::tool_command(ToolId::Lock), None);
    assert_eq!(crate::ui::overlay::tool_command(ToolId::Menu), None);
    assert_eq!(crate::ui::overlay::tool_command(ToolId::Paket), None);
}

#[test]
fn close_behaviour_follows_mode() {
    use crate::state::{close_action, hook_should_be_enabled, CloseAction, Modal, View};
    assert_eq!(close_action(true), CloseAction::Minimize);
    assert_eq!(close_action(false), CloseAction::Block);
    assert!(hook_should_be_enabled(View::Kiosk, None, false));
    assert!(!hook_should_be_enabled(View::Overlay, None, false));
    assert!(hook_should_be_enabled(
        View::Overlay,
        Some(Modal::AfkPin),
        false
    ));
    assert!(hook_should_be_enabled(View::Overlay, None, true));
}

#[test]
fn html_block_colour_is_applied() {
    let blocks = crate::ui::html::parse("<p style=\"color:#34D399\">x</p>");
    assert_eq!(
        blocks[0].1[0].style.color,
        crate::ui::html::parse_color("#34D399")
    );
}
#[test]
fn admin_and_emergency_show_system_instead_of_countdown() {
    assert_eq!(crate::state::timer_text(true, 5078), "System");
    assert_eq!(
        crate::state::timer_text(false, 5078),
        crate::state::human_time(5078)
    );
}
#[test]
fn sesi_extra_only_for_member() {
    use crate::ui::overlay::panels::sesi_extra;
    assert_eq!(sesi_extra(false), 0.0);
    assert!(sesi_extra(true) > 0.0);
}
#[test]
fn extra_height_grows_only_for_member_sesi() {
    use crate::platform::window::overlay_geometry;
    use crate::ui::overlay::card::{extra_height, LAUNCHER_BAR_GAP, LAUNCHER_BAR_H};
    let g = overlay_geometry((1920.0, 1080.0));
    let scale = g.width / 380.0;
    let launcher_extra = (LAUNCHER_BAR_H + LAUNCHER_BAR_GAP) * scale;
    assert_eq!(extra_height(0, g, false), launcher_extra);
    assert!(extra_height(0, g, true) > launcher_extra);
    assert_eq!(extra_height(1, g, true), extra_height(1, g, false));
}

#[test]
fn launcher_modal_and_tool_integration() {
    use crate::state::{hold_fullscreen_modal, modal_fullscreen, Modal, View};
    use crate::ui::overlay::ToolId;

    // Modal Launcher harus fullscreen di mode overlay jika dipanggil
    assert!(modal_fullscreen(View::Overlay, Some(Modal::Launcher)));
    assert!(hold_fullscreen_modal(View::Overlay, Modal::Launcher));

    // ToolId Lock tidak meluncurkan command eksternal bawaan
    assert_eq!(crate::ui::overlay::tool_command(ToolId::Lock), None);
}

#[test]
fn launcher_metrics_responsive_columns() {
    use crate::ui::launcher::get_metrics_for_width;

    let (cols_4k, _) = get_metrics_for_width(2560.0);
    assert_eq!(cols_4k, 10);

    let (cols_1080p, _) = get_metrics_for_width(1920.0);
    assert_eq!(cols_1080p, 9);

    let (cols_768p, _) = get_metrics_for_width(1366.0);
    assert_eq!(cols_768p, 8);

    let (cols_small, _) = get_metrics_for_width(1024.0);
    assert_eq!(cols_small, 6);
}

#[test]
fn image_format_magic_bytes_detection() {
    use crate::poster_cache::detect_image_format;
    use gpui_kit::ImageFormat;

    // PNG signature: 0x89 0x50 0x4E 0x47
    let png_bytes = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00];
    assert_eq!(detect_image_format(&png_bytes), ImageFormat::Png);

    // JPEG signature: 0xFF 0xD8
    let jpg_bytes = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10];
    assert_eq!(detect_image_format(&jpg_bytes), ImageFormat::Jpeg);
}

#[test]
fn game_item_word_and_app_type() {
    use crate::api::models::GameItem;

    let word = GameItem {
        id: 16,
        nama: "Microsoft Word".into(),
        tipe: Some("aplikasi".into()),
        kategori: Some("Utility / Software, Productivity".into()),
        exe_path: Some(r"C:\Program Files\Microsoft Office\root\Office16\WINWORD.EXE".into()),
        argumen: None,
        icon: Some("word.jpg".into()),
        icon_url: Some("/static/uploads/games/word.jpg".into()),
        aktif: Some(true),
    };
    assert!(word.is_aplikasi());
    assert_eq!(word.action_label(), "▶ BUKA");
}
