//! State global yang dibagikan ke setiap handler.

use crate::cache::command::Queues;
use crate::cache::screenshot_request::ScreenshotRequests;
use crate::cache::mismatch::MismatchStore;
use crate::cache::online::OnlineStatusStore;
use crate::cache::pc_network::PcNetworkCache;
use crate::cache::settings::SettingsCache;
use crate::cache::telemetry::{HardwareMetricsStore, ProcessMemoryStore, TelemetryHistoryStore};
use crate::cache::analytics::AnalyticsCache;
use crate::cache::facets::StockFacetsCache;
use crate::cache::uptime::UptimeStore;
use crate::config::{paths, Config};
use crate::db::write_lock::WriteLock;
use crate::services::vnc::vnc_service::VncRegistry;
use crate::utils::logger;
use anyhow::Result;
use sqlx::SqlitePool;
use tokio::sync::MutexGuard;

pub struct AppState {
    pub cfg: Config,
    pub pool: SqlitePool,
    pub settings: SettingsCache,
    pub online: OnlineStatusStore,
    pub pc_network: PcNetworkCache,
    pub commands: Queues,
    pub screenshot_requests: ScreenshotRequests,
    pub mismatch: MismatchStore,
    pub uptime: UptimeStore,
    pub metrics: HardwareMetricsStore,
    pub processes: ProcessMemoryStore,
    pub analytics_cache: AnalyticsCache,
    pub history: TelemetryHistoryStore,
    pub stock_facets: StockFacetsCache,
    pub vnc: VncRegistry,
    pub backup_status: std::sync::Mutex<crate::services::backup::backup_service::ManualStatus>,
    pub backup_auto: std::sync::Mutex<crate::services::backup::backup_service::AutoStatus>,
    pub cloudflared: std::sync::Mutex<Option<std::process::Child>>,
    pub revoked_before: std::sync::Mutex<std::collections::HashMap<i64, i64>>,
    write: WriteLock,
}

impl AppState {
    pub async fn new(cfg: Config) -> Result<Self> {
        paths::ensure(&cfg)?;
        logger::init(&cfg.logs_dir, &cfg.timezone);
        let pool = crate::db::open(&cfg.db_path).await?;
        let report =
            crate::db::migrate::ensure_schema(&pool, &cfg.db_path, &cfg.backup_dir).await?;
        if report.changed() {
            tracing::info!(
                fresh = report.fresh,
                tables = report.created_tables,
                columns = report.added_columns,
                indexes = report.created_indexes,
                snapshot = report.snapshot.as_ref().map(|p| p.display().to_string()),
                "skema database disiapkan"
            );
        }
        let state = Self {
            cfg,
            pool,
            settings: SettingsCache::new(),
            online: OnlineStatusStore::new(),
            pc_network: PcNetworkCache::new(),
            commands: Queues::default(),
            screenshot_requests: ScreenshotRequests::default(),
            mismatch: MismatchStore::default(),
            uptime: UptimeStore::default(),
            metrics: HardwareMetricsStore::default(),
            analytics_cache: AnalyticsCache::new(),
            processes: ProcessMemoryStore::default(),
            history: TelemetryHistoryStore::default(),
            stock_facets: StockFacetsCache::new(),
            vnc: VncRegistry::default(),
            backup_status: std::sync::Mutex::new(Default::default()),
            backup_auto: std::sync::Mutex::new(Default::default()),
            cloudflared: std::sync::Mutex::new(None),
            revoked_before: std::sync::Mutex::new(std::collections::HashMap::new()),
            write: WriteLock::new(),
        };
        let rows: Vec<(i64, i64)> = sqlx::query_as(
            "SELECT id, sesi_revoked_sebelum FROM user WHERE sesi_revoked_sebelum IS NOT NULL",
        )
        .fetch_all(&state.pool)
        .await
        .unwrap_or_default();
        if let Ok(mut m) = state.revoked_before.lock() {
            for (id, cutoff) in rows {
                m.insert(id, cutoff);
            }
            crate::middleware::auth::session::retain_recent_revocations(
                &mut m,
                chrono::Utc::now().timestamp(),
            );
        }
        crate::services::settings::ip_whitelist::seed_defaults(&state).await?;
        crate::services::auth::bootstrap::ensure_initial_admin(&state).await?;
        Ok(state)
    }

    /// Seluruh jalur baca-lalu-tulis memakai gerbang ini.
    pub async fn write(&self) -> MutexGuard<'_, ()> {
        self.write.acquire().await
    }
}