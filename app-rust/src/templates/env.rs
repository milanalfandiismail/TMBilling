use crate::assets::TemplateAssets;
use anyhow::Result;
use minijinja::{Environment, Value};
use std::cell::RefCell;
use std::sync::OnceLock;

use super::format::pisah_ribuan;
use super::functions::url_for;

thread_local! {
    /// Token CSRF milik request yang sedang dirender (dipakai `{{ csrf_token() }}`).
    pub(super) static CSRF: RefCell<String> = const { RefCell::new(String::new()) };
}

pub(super) fn env() -> &'static Environment<'static> {
    static ENV: OnceLock<Environment<'static>> = OnceLock::new();
    ENV.get_or_init(|| {
        let mut env = Environment::new();
        env.set_loader(|name: &str| {
            Ok(TemplateAssets::get(name).map(|f| String::from_utf8_lossy(&f.data).to_string()))
        });
        // Jinja memakai `mapping.get(kunci, bawaan)`; minijinja tidak punya method itu.
        env.set_unknown_method_callback(|_st, value, method, args| {
            if method == "get" && value.kind() == minijinja::value::ValueKind::Map {
                let key = args.first().cloned().unwrap_or_default();
                let bawaan = args.get(1).cloned().unwrap_or_default();
                let v = value.get_item(&key)?;
                return Ok(if v.is_undefined() { bawaan } else { v });
            }
            // Jinja memakai method str bawaan Python; minijinja tidak punya.
            // shortcut: hanya "{:,}" dan "{}" yang dipakai template, perluas bila ada spec lain.
            if method == "format" {
                if let Some(t) = value.as_str() {
                    let mut hasil = String::new();
                    let mut sisa = t;
                    for (i, arg) in args.iter().enumerate() {
                        let _ = i;
                        if let Some(pos) = sisa.find("{:,}").or_else(|| sisa.find("{}")) {
                            let ribuan = sisa[pos..].starts_with("{:,}");
                            hasil.push_str(&sisa[..pos]);
                            let angka = arg.to_string();
                            if ribuan {
                                hasil.push_str(&pisah_ribuan(&angka));
                            } else {
                                hasil.push_str(&angka);
                            }
                            sisa = &sisa[pos + if ribuan { 4 } else { 2 }..];
                        }
                    }
                    hasil.push_str(sisa);
                    return Ok(Value::from(hasil));
                }
            }
            // Method ORM Python (mis. `s.menit_terpakai()`) dipetakan ke kunci tersembunyi `__nama`.
            if let Ok(v) = value.get_attr(&format!("__{method}")) {
                if !v.is_undefined() {
                    return Ok(v);
                }
            }
            if let Some(t) = value.as_str() {
                let hasil = match method {
                    "lower" => t.to_lowercase(),
                    "upper" => t.to_uppercase(),
                    "strip" => t.trim().to_string(),
                    "replace" => {
                        let dari = args.first().map(|a| a.to_string()).unwrap_or_default();
                        let ke = args.get(1).map(|a| a.to_string()).unwrap_or_default();
                        t.replace(&dari, &ke)
                    }
                    _ => return Err(minijinja::Error::from(minijinja::ErrorKind::UnknownMethod)),
                };
                return Ok(Value::from(hasil));
            }
            Err(minijinja::Error::from(minijinja::ErrorKind::UnknownMethod))
        });
        env.add_function("url_for", url_for);
        env.add_function("csrf_token", || CSRF.with(|c| c.borrow().clone()));
        // Jinja memanggil format_display(...) sebagai global; padanan filter Python.
        env.add_function(
            "format_display",
            |state: &minijinja::State,
             raw: Value,
             kwargs: minijinja::value::Kwargs|
             -> Result<String, minijinja::Error> {
                let s = raw.as_str().map(|v| v.to_string()).unwrap_or_default();
                let fmt = kwargs
                    .get::<Option<String>>("fmt")?
                    .unwrap_or_else(|| "%d/%m/%Y %H:%M".to_string());
                let tz_name = state
                    .lookup("user_timezone")
                    .and_then(|v| v.as_str().map(str::to_string))
                    .filter(|v| !v.is_empty())
                    .or_else(|| std::env::var("TIMEZONE").ok())
                    .or_else(|| std::env::var("APP_TIMEZONE").ok())
                    .unwrap_or_else(|| "Asia/Makassar".to_string());
                let label = crate::utils::time::tz_label(&tz_name);
                let resolved_fmt = fmt.replace("%Z", &label);
                Ok(crate::utils::time::parse_dt(&s)
                    .map(|d| {
                        chrono::DateTime::<chrono::Utc>::from_naive_utc_and_offset(d, chrono::Utc)
                            .with_timezone(&crate::utils::time::tz(&tz_name))
                            .format(&resolved_fmt)
                            .to_string()
                    })
                    .unwrap_or(s))
            },
        );
        env.add_function("format_rupiah", |raw: Value| -> String {
            let n: i64 = if raw.is_undefined() || raw.is_none() {
                0
            } else if let Some(v) = raw.as_i64() {
                v
            } else if let Ok(v) = raw.to_string().trim().parse::<f64>() {
                v.round() as i64
            } else {
                0
            };
            let neg = n < 0;
            let s = n.unsigned_abs().to_string();
            let mut out = String::with_capacity(s.len() + s.len() / 3);
            for (i, c) in s.chars().enumerate() {
                if i > 0 && (s.len() - i).is_multiple_of(3) {
                    out.push('.');
                }
                out.push(c);
            }
            if neg {
                format!("-Rp {out}")
            } else {
                format!("Rp {out}")
            }
        });
        env
    })
}
