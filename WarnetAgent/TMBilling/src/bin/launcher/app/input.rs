use gpui_kit::prelude::*;
use gpui_kit::*;

use super::LauncherApp;

fn typed_text(ev: &KeyDownEvent) -> Option<String> {
    if let Some(text) = ev.keystroke.key_char.as_deref() {
        return Some(text.to_string());
    }
    let key = ev.keystroke.key.as_str();
    if key.chars().count() == 1 && key.chars().all(|c| c.is_ascii_graphic()) {
        return Some(key.to_string());
    }
    None
}

impl LauncherApp {
    pub(crate) fn on_key(
        &mut self,
        event: &KeyDownEvent,
        _window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        let key = event.keystroke.key.as_str();
        if key == "backspace" {
            if !self.search_query.is_empty() {
                self.search_query.pop();
                cx.notify();
            }
        } else if let Some(text) = typed_text(event) {
            self.search_query.push_str(&text);
            self.search_focused = true;
            self.caret_on = true;
            cx.notify();
        }
    }
}
