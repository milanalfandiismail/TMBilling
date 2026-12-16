//! Sanitasi HTML berbasis allowlist.

use std::collections::{HashMap, HashSet};

const ALLOWED_TAGS: [&str; 32] = [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "ul",
    "ol",
    "li",
    "blockquote",
    "pre",
    "code",
    "a",
    "span",
    "div",
    "hr",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
    "img",
];

const SAFE_PREFIXES: [&str; 5] = ["http://", "https://", "mailto:", "/", "#"];

/// Allowlist sama dengan `SafeHTMLParser` Python; atribut `on*` dibuang ammonia secara default.
pub fn sanitize_html(input: &str) -> String {
    let mut builder = ammonia::Builder::default();
    builder
        .tags(ALLOWED_TAGS.into_iter().collect::<HashSet<_>>())
        .generic_attributes(["class", "style", "id", "align"].into_iter().collect())
        .tag_attributes(HashMap::from([
            // ammonia menambahkan rel="noopener noreferrer" sendiri; mendeklarasikannya di sini ditolak crate.
            (
                "a",
                ["href", "target", "title", "class"].into_iter().collect(),
            ),
            (
                "img",
                ["src", "alt", "title", "width", "height", "class", "style"]
                    .into_iter()
                    .collect(),
            ),
        ]))
        .url_schemes(["http", "https", "mailto"].into_iter().collect())
        .attribute_filter(|element, attribute, value| {
            let attr = attribute.to_ascii_lowercase();
            if attr == "href" || attr == "src" {
                // Buang karakter kontrol/spasi agar "java\tscript:" tidak lolos.
                let compact: String = value
                    .chars()
                    .filter(|c| !c.is_control() && !c.is_whitespace())
                    .collect::<String>()
                    .to_ascii_lowercase();
                if (element == "img" && compact.starts_with("data:"))
                    || !SAFE_PREFIXES.iter().any(|p| compact.starts_with(p))
                {
                    return None;
                }
            }
            if attr == "style" {
                let low = value.to_ascii_lowercase();
                if low.contains("url(")
                    || low.contains("expression")
                    || low.contains("javascript")
                    || low.contains("@import")
                {
                    return None;
                }
            }
            Some(value.into())
        });
    builder.clean(input).to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitasi_membuang_script_dan_protokol_berbahaya() {
        let out = sanitize_html(
            r#"<p onclick="x()">hai</p><script>alert(1)</script><a href="javascript:alert(1)">a</a>"#,
        );
        assert!(out.contains("<p>hai</p>"), "{out}");
        assert!(!out.contains("script"), "{out}");
        assert!(!out.contains("javascript"), "{out}");
        assert!(!out.contains("onclick"), "{out}");
        let link = sanitize_html(r#"<a href="https://contoh.id" target="_blank">ok</a>"#);
        assert!(link.contains("https://contoh.id"), "{link}");
        assert!(link.contains("target"), "{link}");
    }
}
