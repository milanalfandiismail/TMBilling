use serde_json::{json, Value};

pub const MANUAL_PREFIX: &str = "manual_backup_";

#[derive(Clone, Default)]
pub struct ManualStatus {
    pub running: bool,
    pub status: String,
    pub filename: Option<String>,
    pub message: String,
}

impl ManualStatus {
    pub fn json(&self) -> Value {
        json!({
            "status": if self.status.is_empty() { "idle" } else { self.status.as_str() },
            "filename": self.filename,
            "message": self.message,
        })
    }
}

/// Jeda minimum sebelum backup otomatis dicoba lagi setelah gagal.
pub const RETRY_BACKOFF_SECS: i64 = 600;

/// Status backup otomatis: percobaan terakhir, error, dan provider yang gagal.
#[derive(Clone, Default)]
pub struct AutoStatus {
    pub last_attempt_at: Option<chrono::DateTime<chrono::Utc>>,
    pub last_error: Option<String>,
    pub providers_failed: Vec<String>,
    pub cloud_error: Option<String>,
}

impl AutoStatus {
    /// Kegagalan menahan percobaan berikutnya selama RETRY_BACKOFF_SECS.
    pub fn can_attempt(&self, now: chrono::DateTime<chrono::Utc>) -> bool {
        if self.last_error.is_none() {
            return true;
        }
        match self.last_attempt_at {
            Some(t) => (now - t).num_seconds() >= RETRY_BACKOFF_SECS,
            None => true,
        }
    }

    pub fn start_attempt(&mut self, now: chrono::DateTime<chrono::Utc>) {
        self.last_attempt_at = Some(now);
    }

    pub fn finish(&mut self, error: Option<String>) {
        self.last_error = error;
    }

    pub fn json(&self, now: chrono::DateTime<chrono::Utc>) -> Value {
        let sisa = match (&self.last_error, self.last_attempt_at) {
            (Some(_), Some(t)) => Some((RETRY_BACKOFF_SECS - (now - t).num_seconds()).max(0)),
            _ => None,
        };
        json!({
            "last_attempt_at": self.last_attempt_at.map(|t| t.to_rfc3339()),
            "last_error": self.last_error,
            "providers_failed": self.providers_failed,
            "cloud_error": self.cloud_error,
            "next_retry_in_secs": sisa,
        })
    }
}
