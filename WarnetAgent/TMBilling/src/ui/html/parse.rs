use super::style::{style_from_attrs, Run, Style};

fn decode(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(pos) = rest.find('&') {
        out.push_str(&rest[..pos]);
        let tail = &rest[pos..];
        let entity = tail.find(';').map(|end| (&tail[1..end], end));
        match entity {
            Some((name, end)) => {
                let ch = match name {
                    "amp" => Some('&'),
                    "lt" => Some('<'),
                    "gt" => Some('>'),
                    "quot" => Some('"'),
                    "apos" | "#39" => Some(char::from(39)),
                    "nbsp" => Some(' '),
                    _ => None,
                };
                match ch {
                    Some(c) => {
                        out.push(c);
                        rest = &tail[end + 1..];
                    }
                    None => {
                        out.push('&');
                        rest = &tail[1..];
                    }
                }
            }
            None => {
                out.push_str(tail);
                rest = "";
            }
        }
    }
    out.push_str(rest);
    out
}

fn is_block(tag: &str) -> bool {
    matches!(
        tag,
        "p" | "div"
            | "li"
            | "tr"
            | "br"
            | "h1"
            | "h2"
            | "h3"
            | "h4"
            | "h5"
            | "h6"
            | "ul"
            | "ol"
            | "table"
    )
}

fn is_inline(tag: &str) -> bool {
    matches!(
        tag,
        "b" | "strong" | "i" | "em" | "u" | "s" | "span" | "a" | "font" | "small" | "code"
    )
}

/// Blok teks + gaya, dipakai bersama oleh render dan text_of.
pub(crate) fn parse(html: &str) -> Vec<(String, Vec<Run>)> {
    let mut blocks: Vec<(String, Vec<Run>)> = Vec::new();
    let mut runs: Vec<Run> = Vec::new();
    let mut style = Style::default();
    let mut stack: Vec<Style> = Vec::new();
    let mut tag = String::new();
    let mut rest = html;

    let flush = |runs: &mut Vec<Run>, blocks: &mut Vec<(String, Vec<Run>)>, tag: &str| {
        if runs.iter().any(|r| !r.text.trim().is_empty()) {
            blocks.push((tag.to_string(), std::mem::take(runs)));
        } else {
            runs.clear();
        }
    };

    while let Some(lt) = rest.find('<') {
        let text = &rest[..lt];
        if !text.is_empty() {
            let text = decode(text);
            match runs.last_mut() {
                Some(run) if run.style == style => run.text.push_str(&text),
                _ => runs.push(Run {
                    text,
                    style: style.clone(),
                }),
            }
        }
        let Some(gt) = rest[lt..].find('>') else {
            break;
        };
        let inner = &rest[lt + 1..lt + gt];
        rest = &rest[lt + gt + 1..];

        let closing = inner.starts_with('/');
        let body = inner.trim_start_matches('/').trim();
        let name: String = body
            .chars()
            .take_while(|c| c.is_ascii_alphanumeric())
            .collect::<String>()
            .to_ascii_lowercase();
        let attrs = &body[name.len()..];

        if closing {
            if is_block(&name) {
                flush(&mut runs, &mut blocks, &tag);
                tag.clear();
            } else if is_inline(&name) {
                style = stack.pop().unwrap_or_default();
            }
            continue;
        }

        if is_block(&name) {
            flush(&mut runs, &mut blocks, &tag);
            tag = name.clone();
            stack.clear();
            style = style_from_attrs(attrs, &Style::default());
        } else if is_inline(&name) {
            stack.push(style.clone());
            style = style_from_attrs(attrs, &style);
            if name == "b" || name == "strong" {
                style.bold = true;
            }
            if name == "i" || name == "em" {
                style.italic = true;
            }
            if name == "u" {
                style.underline = true;
            }
        }
    }
    flush(&mut runs, &mut blocks, &tag);
    blocks
}
