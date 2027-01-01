use gpui_kit::{Image, ImageFormat};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::Instant;

const MAX_POSTER_CACHE_ENTRIES: usize = 256;

struct PosterEntry {
    image: Arc<Image>,
    last_used: Instant,
}

struct PosterCache {
    entries: HashMap<String, PosterEntry>,
    max_entries: usize,
}

impl PosterCache {
    fn new(max_entries: usize) -> Self {
        Self {
            entries: HashMap::new(),
            max_entries,
        }
    }

    fn get(&mut self, url: &str) -> Option<Arc<Image>> {
        let entry = self.entries.get_mut(url)?;
        entry.last_used = Instant::now();
        Some(entry.image.clone())
    }

    fn remember(&mut self, url: &str, format: ImageFormat, bytes: &[u8]) -> Arc<Image> {
        if let Some(existing) = self.entries.get_mut(url) {
            existing.last_used = Instant::now();
            return existing.image.clone();
        }
        let image = Arc::new(Image::from_bytes(format, bytes.to_vec()));
        self.entries.insert(
            url.to_string(),
            PosterEntry {
                image: image.clone(),
                last_used: Instant::now(),
            },
        );
        while self.entries.len() > self.max_entries {
            let oldest = self
                .entries
                .iter()
                .min_by_key(|(_, entry)| entry.last_used)
                .map(|(key, _)| key.clone());
            match oldest {
                Some(key) => {
                    self.entries.remove(&key);
                }
                None => break,
            }
        }
        image
    }

    fn clear(&mut self) {
        self.entries.clear();
    }
}

#[allow(dead_code)] // dipakai TMGameLauncher via lib
static POSTER_CACHE: Mutex<Option<PosterCache>> = Mutex::new(None);

/// Ambil gambar dari cache memori jika sudah pernah di-decode.
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn get_poster(url: &str) -> Option<Arc<Image>> {
    let mut lock = POSTER_CACHE.lock().ok()?;
    lock.as_mut()?.get(url)
}

/// Simpan hasil decode poster ke cache RAM.
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn remember_poster(url: &str, format: ImageFormat, bytes: &[u8]) -> Arc<Image> {
    let mut lock = POSTER_CACHE.lock().unwrap_or_else(|e| e.into_inner());
    lock.get_or_insert_with(|| PosterCache::new(MAX_POSTER_CACHE_ENTRIES))
        .remember(url, format, bytes)
}

/// Cek apakah poster sudah ada di cache.
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn has_poster(url: &str) -> bool {
    get_poster(url).is_some()
}

#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn store_poster(url: &str, format: ImageFormat, bytes: &[u8]) -> Arc<Image> {
    remember_poster(url, format, bytes)
}

/// Deteksi format gambar dari signature magic bytes secara otomatis
pub fn detect_image_format(bytes: &[u8]) -> ImageFormat {
    if bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47]) {
        ImageFormat::Png
    } else {
        ImageFormat::Jpeg
    }
}

/// Simpan poster ke cache RAM dengan deteksi otomatis format PNG/JPEG
#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn store_poster_auto(url: &str, bytes: &[u8]) -> Arc<Image> {
    let fmt = detect_image_format(bytes);
    remember_poster(url, fmt, bytes)
}

#[allow(dead_code)] // dipakai TMGameLauncher via lib
pub fn clear_cache() {
    if let Ok(mut lock) = POSTER_CACHE.lock() {
        if let Some(cache) = lock.as_mut() {
            cache.clear();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cache_poster_dibatasi_lru_256_entri() {
        clear_cache();
        let bytes = [0xFF, 0xD8, 0xFF, 0xD9];
        for i in 0..=256 {
            remember_poster(&format!("u{i}"), ImageFormat::Jpeg, &bytes);
        }
        assert!(get_poster("u0").is_none());
        assert!(get_poster("u256").is_some());
    }
}
