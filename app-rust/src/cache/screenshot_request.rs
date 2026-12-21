//! Deadline permintaan screenshot per PC (timeout 30 detik).

use std::collections::HashMap;
use std::sync::Mutex;

pub const SCREENSHOT_TIMEOUT_MS: i64 = 30_000;

#[derive(Default)]
pub struct ScreenshotRequests {
    inner: Mutex<HashMap<i64, i64>>,
}

impl ScreenshotRequests {
    pub fn mulai(&self, pc_id: i64) -> (i64, i64) {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let now_ms = chrono::Utc::now().timestamp_millis();
        let deadline = now_ms + SCREENSHOT_TIMEOUT_MS;
        map.insert(pc_id, deadline);
        (now_ms, deadline)
    }

    pub fn deadline(&self, pc_id: i64, now_ms: i64) -> Option<i64> {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        match map.get(&pc_id).copied() {
            Some(deadline) if deadline > now_ms => Some(deadline),
            Some(_) => {
                map.remove(&pc_id);
                None
            }
            None => None,
        }
    }

    pub fn aktif(&self, pc_id: i64, now_ms: i64) -> bool {
        self.deadline(pc_id, now_ms).is_some()
    }

    pub fn selesai(&self, pc_id: i64) {
        self.inner
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(&pc_id);
    }
}
