//! Antrean perintah per PC (GUI reguler & cepat/VNC).

use std::collections::{HashMap, VecDeque};
use std::sync::Mutex;

pub const MAX_COMMAND_QUEUE_PER_PC: usize = 10;
const DEDUPLICATED: [&str; 2] = ["lock", "unlock"];

#[derive(Default)]
pub struct CommandQueue {
    inner: Mutex<HashMap<i64, VecDeque<String>>>,
}

impl CommandQueue {
    pub fn push(&self, pc_id: i64, cmd: &str) {
        if pc_id <= 0 || cmd.is_empty() {
            return;
        }
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let q = map.entry(pc_id).or_default();
        if DEDUPLICATED.contains(&cmd) && q.iter().any(|c| c == cmd) {
            return;
        }
        q.push_back(cmd.to_string());
        while q.len() > MAX_COMMAND_QUEUE_PER_PC {
            if let Some(pos) = q.iter().position(|c| c == "screenshot") {
                q.remove(pos);
            } else {
                q.pop_front();
            }
        }
    }

    /// Ganti seluruh command screenshot PC secara atomik; urutan command lain tetap.
    pub fn replace_screenshot(&self, pc_id: i64) {
        if pc_id <= 0 {
            return;
        }
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let q = map.entry(pc_id).or_default();
        q.retain(|c| c != "screenshot");
        q.push_back("screenshot".to_string());
        while q.len() > MAX_COMMAND_QUEUE_PER_PC {
            q.pop_front();
        }
    }

    /// Perintah berstruktur (mis. VNC start) disimpan sebagai JSON string.
    pub fn push_json(&self, pc_id: i64, cmd: serde_json::Value) {
        self.push(pc_id, &cmd.to_string());
    }

    pub fn pop(&self, pc_id: i64) -> Option<String> {
        let mut map = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let q = map.get_mut(&pc_id)?;
        let hasil = if let Some(pos) = q.iter().position(|c| c != "screenshot") {
            q.remove(pos)
        } else {
            q.pop_front()
        };
        if q.is_empty() {
            map.remove(&pc_id);
        }
        hasil
    }

    pub fn clear(&self, pc_id: i64) {
        self.inner.lock().unwrap_or_else(|e| e.into_inner()).remove(&pc_id);
    }
}

#[derive(Default)]
pub struct Queues {
    pub regular: CommandQueue,
    pub fast: CommandQueue,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replace_screenshot_tetap_dibatasi() {
        let q = CommandQueue::default();
        for i in 0..MAX_COMMAND_QUEUE_PER_PC {
            q.push(1, &format!("cmd{i}"));
        }
        q.replace_screenshot(1);
        let map = q.inner.lock().unwrap();
        let v = map.get(&1).unwrap();
        assert_eq!(v.len(), MAX_COMMAND_QUEUE_PER_PC);
        assert_eq!(v.front().map(String::as_str), Some("cmd1"));
        assert_eq!(v.back().map(String::as_str), Some("screenshot"));
    }

    #[test]
    fn pop_menghapus_key_kosong() {
        let q = CommandQueue::default();
        q.push(1, "lock");
        assert_eq!(q.pop(1).as_deref(), Some("lock"));
        assert!(q.inner.lock().unwrap().get(&1).is_none());
    }
}
