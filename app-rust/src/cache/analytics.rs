//! Cache 5 menit hasil analytics owner per rentang tanggal.

use serde_json::Value;
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};

const TTL: Duration = Duration::from_secs(300);

#[derive(Default)]
pub struct AnalyticsCache {
    inner: Mutex<HashMap<String, (Instant, Value)>>,
}

impl AnalyticsCache {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn get(&self, key: &str) -> Option<Value> {
        let g = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        g.get(key)
            .filter(|(at, _)| at.elapsed() < TTL)
            .map(|(_, v)| v.clone())
    }

    pub fn set(&self, key: &str, value: Value) {
        let mut g = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        if g.len() >= 32 {
            g.retain(|_, (at, _)| at.elapsed() < TTL);
        }
        g.insert(key.to_string(), (Instant::now(), value));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn set_get_hit() {
        let c = AnalyticsCache::new();
        assert!(c.get("a|b").is_none());
        c.set("a|b", json!({"ok": true}));
        assert_eq!(c.get("a|b").unwrap()["ok"], true);
        assert!(c.get("lain|lain").is_none());
    }
}
