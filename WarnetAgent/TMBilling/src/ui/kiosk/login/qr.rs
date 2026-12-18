use gpui_kit::prelude::*;
use gpui_kit::*;

use crate::state::TmApp;
use crate::ui::kiosk::KioskActions;

/// Tile QR tiruan: matriks 21x21 tetap, diganti QR asli di Task 12.
const QR_MOCK: [&str; 21] = [
    "#######.##.#..#######",
    "#.....#.##.##.#.....#",
    "#.###.#.###.#.#.###.#",
    "#.###.#.#...#.#.###.#",
    "#.###.#..#.##.#.###.#",
    "#.....#.##.#..#.....#",
    "#######.#.#.#.#######",
    ".........#.##........",
    "#.##..##..#....#.##.#",
    ".#.....#........#....",
    "##.#.####.###.##....#",
    "##..##.##..####......",
    "#....####.###########",
    "..........#####....##",
    "#######.##.##..#.#...",
    "#.....#..###...##....",
    "#.###.#...#.#####..#.",
    "#.###.#...#####......",
    "#.###.#.#.....#.#..##",
    "#.....#...###..#...#.",
    "#######.##....#..####",
];

pub(crate) fn qr_tile(size: f32) -> impl IntoElement {
    let unit = ((size / 21.0) * 2.0).floor() / 2.0;
    let mut tile = div()
        .w(px(size))
        .h(px(size))
        .flex_shrink_0()
        .flex()
        .flex_col();
    for line in QR_MOCK {
        let mut row = div().flex().flex_row().flex_shrink_0();
        for ch in line.chars() {
            row = row.child(
                div()
                    .flex_shrink_0()
                    .w(px(unit))
                    .h(px(unit))
                    .bg(if ch == '#' {
                        rgb(0x0A0A0A)
                    } else {
                        rgb(0xFFFFFF)
                    }),
            );
        }
        tile = tile.child(row);
    }
    tile
}

pub(super) fn qr_tap(app: &TmApp, size: f32, actions: &KioskActions) -> AnyElement {
    let open = actions.qris.clone();
    div()
        .id("kiosk-qris")
        .cursor_pointer()
        .on_click(move |_, w, cx| open(true, w, cx))
        .child(qr_image(app, size))
        .into_any_element()
}

pub(crate) fn qr_image(app: &TmApp, size: f32) -> impl IntoElement {
    match &app.qris_image {
        Some(image) => div()
            .w(px(size))
            .h(px(size))
            .flex_shrink_0()
            .child(
                img(image.clone())
                    .w(px(size))
                    .h(px(size))
                    .object_fit(ObjectFit::Contain),
            )
            .into_any_element(),
        None => qr_tile(size).into_any_element(),
    }
}
