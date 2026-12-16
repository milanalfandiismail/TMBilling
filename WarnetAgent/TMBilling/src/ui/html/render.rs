use gpui_kit::prelude::*;
use gpui_kit::*;

use gpui_kit::Rgba;

use super::parse::parse;

/// Teks polos, dipakai untuk pencarian dan test.
pub fn text_of(html: &str) -> String {
    parse(html)
        .into_iter()
        .map(|(_, runs)| {
            let mut line = String::new();
            for run in runs {
                line.push_str(&run.text);
            }
            line.trim().to_string()
        })
        .filter(|l| !l.is_empty())
        .collect::<Vec<_>>()
        .join("\n")
}

pub fn render_html(html: &str, base: f32, fallback: Rgba) -> AnyElement {
    let mut column = div().flex().flex_col().w_full().gap(px(6.0));
    let blocks = parse(html);
    if blocks.is_empty() {
        return div()
            .text_size(px(base))
            .text_color(fallback)
            .child(text_of(html))
            .into_any_element();
    }
    for (tag, runs) in blocks {
        let heading = tag.starts_with('h');
        let mut row = div()
            .flex()
            .flex_row()
            .flex_wrap()
            .items_baseline()
            .w_full();
        if tag == "li" {
            row = row.child(
                div()
                    .w(px(14.0))
                    .flex_shrink_0()
                    .text_size(px(base))
                    .text_color(fallback)
                    .child("•"),
            );
        }
        let mut text = div().flex().flex_row().flex_wrap().flex_1();
        for run in runs {
            let mut el = div()
                .text_size(px(if heading { base + 2.0 } else { base }))
                .text_color(run.style.color.unwrap_or(fallback))
                .child(run.text);
            if run.style.bold || heading {
                el = el.font_weight(FontWeight::BOLD);
            }
            if run.style.italic {
                el = el.italic();
            }
            if run.style.underline {
                el = el.underline();
            }
            text = text.child(el);
        }
        row = row.child(text);
        column = column.child(row);
    }
    column.into_any_element()
}
