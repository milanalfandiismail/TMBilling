//! Akumulasi detik online & billing per PC di RAM; scheduler yang mem-flush ke DB.

use std::collections::HashMap;
use std::sync::Mutex;

#[derive(Default, Clone, Copy)]
pub struct UptimeAcc {
    pub online: i64,
    pub billing: i64,
    pub billing_active: bool,
}

#[derive(Default)]
pub struct UptimeStore {
    inner: Mutex<HashMap<i64, UptimeAcc>>,
    last_tick: Mutex<HashMap<i64, i64>>,
}

impl UptimeStore {
    pub fn set_billing(&self, pc_id: i64, active: bool) {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        map.entry(pc_id).or_default().billing_active = active;
    }

    /// Tambah satu detak (default 60 detik) ke akumulator PC.
    pub fn add(&self, pc_id: i64, seconds: i64) {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let acc = map.entry(pc_id).or_default();
        acc.online += seconds;
        if acc.billing_active {
            acc.billing += seconds;
        }
    }

    /// Satu detak telemetri: selisih waktu sejak detak terakhir (maks 60 s).
    pub fn heartbeat(&self, pc_id: i64, billing: bool, now: i64) {
        let prev = {
            let mut ticks = self.last_tick.lock().unwrap_or_else(|e| e.into_inner());
            
            ticks.insert(pc_id, now)
        };
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let acc = map.entry(pc_id).or_default();
        acc.billing_active = billing;
        if let Some(p) = prev {
            let delta = (now - p).clamp(0, 60);
            acc.online += delta;
            if billing {
                acc.billing += delta;
            }
        }
    }

    /// Ambil akumulator lalu kosongkan (dipakai scheduler saat flush ke DB).
    pub fn drain(&self) -> Vec<(i64, UptimeAcc)> {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let hasil = map.iter().map(|(k, v)| (*k, *v)).collect();
        for acc in map.values_mut() {
            acc.online = 0;
            acc.billing = 0;
        }
        hasil
    }

    /// Hapus PC dari akumulator dan tick (misal saat PC dihapus/di-decommission).
    pub fn remove_pc(&self, pc_id: i64) {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        map.remove(&pc_id);
        let mut ticks = self.last_tick.lock().unwrap_or_else(|e| e.into_inner());
        ticks.remove(&pc_id);
    }

    /// Bersihkan PC offline yang sudah lama tidak mengirim heartbeat (> 1 jam).
    pub fn cleanup_stale_ticks(&self, now: i64, max_age_secs: i64) {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let mut ticks = self.last_tick.lock().unwrap_or_else(|e| e.into_inner());
        ticks.retain(|_, last| now - *last <= max_age_secs);
        let live: std::collections::HashSet<i64> = ticks.keys().copied().collect();
        map.retain(|id, _| live.contains(id));
    }

    pub fn snapshot(&self) -> Vec<(i64, UptimeAcc)> {
        self.inner
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .iter()
            .map(|(k, v)| (*k, *v))
            .collect()
    }

    /// Kurangi akumulator sebesar delta yang sudah sukses ditulis ke DB.
    pub fn deduct(&self, flushed: &[(i64, i64, i64)]) {
        if flushed.is_empty() {
            return;
        }
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        for (pc_id, online, billing) in flushed {
            let Some(acc) = map.get_mut(pc_id) else { continue };
            acc.online = (acc.online - online).max(0);
            acc.billing = (acc.billing - billing).max(0);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cleanup_stale_ticks_membersihkan_inner_dan_last_tick() {
        let store = UptimeStore::default();
        store.heartbeat(1, true, 100);
        store.heartbeat(2, false, 100);
        store.cleanup_stale_ticks(100 + 3601, 3600);
        assert!(store.snapshot().is_empty());
        assert!(store.last_tick.lock().unwrap().is_empty());
    }
}
