use anyhow::Result;
use minijinja::Value;
use std::collections::HashMap;
use std::sync::OnceLock;

/// Peta endpoint → path. Diperluas saat portal publik diport (Task 12).
fn routes() -> &'static HashMap<&'static str, &'static str> {
    static MAP: OnceLock<HashMap<&'static str, &'static str>> = OnceLock::new();
    MAP.get_or_init(|| {
        HashMap::from([
            ("public.landing", "/"),
            ("public.livepc", "/livepc"),
            ("public.paket", "/paket"),
            ("public.spesifikasi", "/spesifikasi"),
            ("public.games", "/games"),
            ("public.tv", "/tv"),
            ("public.tv_static", "/tv/static"),
            ("member_portal.login_page", "/member/login"),
            ("member_portal.dashboard_page", "/member/dashboard"),
            ("static", "/static"),
            ("kasir.login", "/kasir/login"),
            ("kasir.index", "/kasir/"),
        ])
    })
}

pub fn url_for(args: minijinja::value::Rest<Value>, kwargs: minijinja::value::Kwargs)
    -> Result<String, minijinja::Error> {
    let name = args.0.first().map(|v| v.to_string()).unwrap_or_default();
    let base = routes().get(name.as_str()).copied().unwrap_or("/");
    // Jinja memanggil url_for('static', filename='…') dengan argumen kata kunci.
    if let Some(f) = kwargs.get::<Option<String>>("filename")? {
        return Ok(format!("{base}/{f}"));
    }
    let path = match args.0.get(1).and_then(|v| v.as_str()) {
        Some(s) => format!("{base}/{s}"),
        None => base.to_string(),
    };
    let mut query_parts = Vec::new();
    for key in kwargs.args() {
        if let Ok(val) = kwargs.get::<Value>(key) {
            if !val.is_undefined() && !val.is_none() {
                query_parts.push(format!("{key}={val}"));
            }
        }
    }
    if query_parts.is_empty() {
        Ok(path)
    } else {
        Ok(format!("{path}?{}", query_parts.join("&")))
    }
}
