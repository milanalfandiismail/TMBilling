use crate::theme::c;
use gpui_kit::Rgba;

#[derive(Clone, PartialEq, Default)]
pub(crate) struct Style {
    pub(crate) color: Option<Rgba>,
    pub(super) bold: bool,
    pub(super) italic: bool,
    pub(super) underline: bool,
}

#[derive(Clone)]
pub(crate) struct Run {
    pub(super) text: String,
    pub(crate) style: Style,
}

/// Warna dari atribut style: #rgb, #rrggbb, rgb(r,g,b), atau nama umum.
pub fn parse_color(value: &str) -> Option<Rgba> {
    let v = value.trim().to_ascii_lowercase();
    if let Some(hex) = v.strip_prefix('#') {
        let digits: String = hex.chars().filter(|c| c.is_ascii_hexdigit()).collect();
        return match digits.len() {
            3 => {
                let d: Vec<u32> = digits.chars().filter_map(|c| c.to_digit(16)).collect();
                Some(c(((d[0] * 17) << 16) | ((d[1] * 17) << 8) | (d[2] * 17)))
            }
            6 => u32::from_str_radix(&digits, 16).ok().map(c),
            _ => None,
        };
    }
    if let Some(rest) = v.strip_prefix("rgb(").and_then(|r| r.strip_suffix(')')) {
        let parts: Vec<u32> = rest
            .split(',')
            .filter_map(|p| p.trim().parse::<u32>().ok())
            .collect();
        if parts.len() == 3 {
            return Some(c((parts[0].min(255) << 16)
                | (parts[1].min(255) << 8)
                | parts[2].min(255)));
        }
        return None;
    }
    let hex = match v.as_str() {
        "red" => 0xF87171,
        "green" => 0x34D399,
        "blue" => 0x60A5FA,
        "yellow" => 0xFBBF24,
        "orange" => 0xF97316,
        "gray" | "grey" => 0xA3A3A3,
        "white" => 0xFFFFFF,
        "black" => 0x000000,
        _ => return None,
    };
    Some(c(hex))
}

pub(super) fn style_from_attrs(attrs: &str, current: &Style) -> Style {
    let mut style = current.clone();
    let lower = attrs.to_ascii_lowercase();
    if let Some(pos) = lower.find("style=") {
        let rest = attrs[pos + 6..].trim_start_matches(['"', char::from(39)]);
        let value = rest
            .split(['"', char::from(39)])
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();
        for part in value.split(';') {
            if let Some(color) = part.trim().strip_prefix("color:") {
                if let Some(rgba) = parse_color(color) {
                    style.color = Some(rgba);
                }
            }
        }
    }
    if let Some(pos) = lower.find("color=") {
        let rest = attrs[pos + 6..].trim_start_matches(['"', char::from(39)]);
        let value = rest.split(['"', char::from(39)]).next().unwrap_or("");
        if let Some(rgba) = parse_color(value) {
            style.color = Some(rgba);
        }
    }
    style
}
