use anyhow::Result;
use minijinja::Value;

use super::env::{env, CSRF};

pub fn render_with(name: &str, ctx: Value, csrf: &str) -> Result<String> {
    CSRF.with(|c| *c.borrow_mut() = csrf.to_string());
    render(name, ctx)
}

pub fn render(name: &str, ctx: Value) -> Result<String> {
    Ok(env().get_template(name)?.render(ctx)?)
}
