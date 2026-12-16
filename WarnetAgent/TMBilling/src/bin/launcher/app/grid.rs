use gpui_kit::prelude::*;
use gpui_kit::*;

use tmbilling_core::api::models::GameItem;
use tmbilling_core::theme::TM;
use tmbilling_core::ui::launcher::card::{self, CardMetrics};

use super::LauncherApp;

pub(super) fn build_grid(
    entity: Entity<LauncherApp>,
    filtered: &[&GameItem],
    metrics: CardMetrics,
) -> impl IntoElement {
    let mut grid = div()
        .flex()
        .flex_row()
        .flex_wrap()
        .items_start()
        .gap(px(14.0))
        .justify_start()
        .w_full();

    for item in filtered {
        let ent = entity.clone();
        grid = grid.child(card::poster_card(
            item,
            metrics,
            move |title: &str, exe: &str, args: Option<&str>, _w: &mut Window, cx: &mut App| {
                let title_s = title.to_string();
                let exe_s = exe.to_string();
                let args_s = args.map(|s| s.to_string());
                ent.update(cx, |this, cx| {
                    this.launch_game(&title_s, &exe_s, args_s.as_deref(), cx);
                });
            },
        ));
    }

    if filtered.is_empty() {
        grid = grid.child(
            div()
                .w_full()
                .h(px(320.0))
                .flex()
                .flex_col()
                .items_center()
                .justify_center()
                .gap(px(8.0))
                .child(
                    div()
                        .text_size(px(15.0))
                        .font_weight(FontWeight::BOLD)
                        .text_color(TM.dim)
                        .child("Tidak ada game atau aplikasi yang ditemukan"),
                )
                .child(
                    div()
                        .text_size(px(12.0))
                        .text_color(TM.muted)
                        .child("Coba periksa kata kunci pencarian atau kategori filter"),
                ),
        );
    }

    grid
}
