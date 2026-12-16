#![allow(unused_imports)]
mod parse;
mod render;
mod style;

pub(crate) use parse::parse;
pub use render::{render_html, text_of};
pub use style::parse_color;
pub(crate) use style::{Run, Style};
