use gpui_kit::prelude::*;
use gpui_kit::*;

use super::view;
use super::LauncherApp;

impl Render for LauncherApp {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        view::render_launcher(self, window, cx)
    }
}
