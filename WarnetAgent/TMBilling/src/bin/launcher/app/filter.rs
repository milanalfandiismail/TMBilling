use tmbilling_core::api::models::GameItem;

pub(super) fn resolution_label(vp_w: f32) -> &'static str {
    if vp_w >= 2400.0 {
        "2560x1440"
    } else if vp_w >= 1600.0 {
        "1920x1080"
    } else if vp_w >= 1200.0 {
        "1366x768"
    } else {
        "1024x768"
    }
}

pub(super) fn filter_games<'a>(
    games: &'a [GameItem],
    active_tab: usize,
    search_query: &str,
) -> Vec<&'a GameItem> {
    games
        .iter()
        .filter(|g| {
            if active_tab == 1 && g.is_aplikasi() {
                return false;
            }
            if active_tab == 2 && !g.is_aplikasi() {
                return false;
            }
            if !search_query.is_empty() {
                let q = search_query.to_lowercase();
                let match_name = g.nama.to_lowercase().contains(&q);
                let match_cat = g
                    .kategori
                    .as_deref()
                    .map(|k| k.to_lowercase().contains(&q))
                    .unwrap_or(false);
                return match_name || match_cat;
            }
            true
        })
        .collect()
}
