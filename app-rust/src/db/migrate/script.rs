use anyhow::Result;
use sqlx::SqliteConnection;

pub(super) async fn exec_script(conn: &mut SqliteConnection, script: &str) -> Result<()> {
    let mut stmts = Vec::new();
    let mut cur = String::new();
    let mut chars = script.chars().peekable();
    let mut single = false;
    let mut double = false;
    let mut line_comment = false;
    let mut block_comment = false;
    let mut trigger = false;
    let mut begin_depth = 0usize;
    let mut word = String::new();
    while let Some(c) = chars.next() {
        if line_comment {
            cur.push(c);
            if c == '\n' {
                line_comment = false;
            }
            continue;
        }
        if block_comment {
            cur.push(c);
            if c == '*' && chars.peek() == Some(&'/') {
                cur.push(chars.next().unwrap());
                block_comment = false;
            }
            continue;
        }
        if single {
            cur.push(c);
            if c == '\'' {
                if chars.peek() == Some(&'\'') {
                    cur.push(chars.next().unwrap());
                } else {
                    single = false;
                }
            }
            continue;
        }
        if double {
            cur.push(c);
            if c == '"' {
                if chars.peek() == Some(&'"') {
                    cur.push(chars.next().unwrap());
                } else {
                    double = false;
                }
            }
            continue;
        }
        if c == '-' && chars.peek() == Some(&'-') {
            cur.push(c);
            cur.push(chars.next().unwrap());
            line_comment = true;
            continue;
        }
        if c == '/' && chars.peek() == Some(&'*') {
            cur.push(c);
            cur.push(chars.next().unwrap());
            block_comment = true;
            continue;
        }
        if c == '\'' {
            single = true;
            cur.push(c);
            continue;
        }
        if c == '"' {
            double = true;
            cur.push(c);
            continue;
        }
        if c.is_ascii_alphabetic() || c == '_' {
            word.push(c.to_ascii_uppercase());
            cur.push(c);
            continue;
        }
        if !word.is_empty() {
            if word == "TRIGGER" && cur.to_ascii_uppercase().contains("CREATE") {
                trigger = true;
            } else if trigger && word == "BEGIN" {
                begin_depth += 1;
            } else if trigger && word == "END" && begin_depth > 0 {
                begin_depth -= 1;
            }
            word.clear();
        }
        if c == ';' && (!trigger || begin_depth == 0) {
            let stmt = cur.trim();
            if !stmt.is_empty() {
                stmts.push(stmt.to_string());
            }
            cur.clear();
            trigger = false;
            begin_depth = 0;
            continue;
        }
        cur.push(c);
    }
    let sisa = cur.trim();
    if !sisa.is_empty() {
        stmts.push(sisa.to_string());
    }
    for stmt in stmts {
        sqlx::query(&stmt).execute(&mut *conn).await?;
    }
    Ok(())
}
