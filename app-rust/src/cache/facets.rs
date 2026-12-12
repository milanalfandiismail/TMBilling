//! Cache 60 detik untuk facet log stok (operator & tanggal mentah UTC).
//!
//! Halaman log stok melakukan 3 query; dua query facet hanya berubah saat ada
//! restock, jadi cukup di-cache dan diinvalidasi dari `menu_service::tambah_stok`.

use std::sync::Mutex;
use std::time::{Duration, Instant};

const TTL: Duration = Duration::from_secs(60);

#[derive(Debug, Clone)]
pub struct StockFacets {
    pub operators: Vec<String>,
    pub dates: Vec<String>,
}

#[derive(Default)]
pub struct StockFacetsCache {
    inner: Mutex<Option<(Instant, StockFacets)>>,
}

impl StockFacetsCache {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn get(&self) -> Option<StockFacets> {
        let g = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        g.as_ref()
            .filter(|(at, _)| at.elapsed() < TTL)
            .map(|(_, f)| f.clone())
    }

    pub fn set(&self, f: StockFacets) {
        let mut g = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        *g = Some((Instant::now(), f));
    }

    pub fn invalidate(&self) {
        let mut g = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        *g = None;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn set_get_invalidate() {
        let c = StockFacetsCache::new();
        assert!(c.get().is_none());
        c.set(StockFacets {
            operators: vec!["andi".into()],
            dates: vec!["2026-01-01 00:00:00".into()],
        });
        let f = c.get().expect("cache terisi");
        assert_eq!(f.operators, vec!["andi".to_string()]);
        assert_eq!(f.dates.len(), 1);
        c.invalidate();
        assert!(c.get().is_none());
    }
}
