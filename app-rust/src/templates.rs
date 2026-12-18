//! Render template Jinja (minijinja) yang di-embed, dengan global `url_for`.

mod env;
mod format;
mod functions;
mod render;
#[cfg(test)]
mod tests;

pub use functions::url_for;
pub use render::{render, render_with};
