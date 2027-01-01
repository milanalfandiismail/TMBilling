mod parse;
mod render;
mod style;

#[cfg(test)]
pub(crate) use parse::parse;
pub use render::render_html;
#[cfg(test)]
pub use render::text_of;
#[cfg(test)]
pub use style::parse_color;
