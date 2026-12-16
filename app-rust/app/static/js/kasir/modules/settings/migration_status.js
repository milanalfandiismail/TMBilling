// app/static/js/kasir/modules/settings/migration_status.js
(function () {
  const ns = window.__TM_SettingsMigration = window.__TM_SettingsMigration || {};

  ns.load = async function (self) {
        self._pageSize = self._calcPageSize();
        try {
            const data = await API.request('/api/v1/kasir/settings/migration/status');
            if (data && data.success) {
                self._status = data;
                self._historyList = data.history || [];
                self.renderStatus(data);
                
                const countBadge = document.getElementById('migration-total-count');
                if (countBadge) {
                    countBadge.textContent = `${self._historyList.length} Migrasi`;
                }

                self._currentPage = 1;
                self.renderHistoryPage();
            } else {
                self.renderError('Gagal memuat status migrasi');
            }
        } catch (err) {
            console.error('[Migration] Error loading status:', err);
            self.renderError(err.message || 'Koneksi error');
        }
  };

  ns.renderStatus = function (self, data) {
        const badge = document.getElementById('migration-status-badge');
        const summary = document.getElementById('migration-schema-summary');

        if (badge) {
            if (data.needs_upgrade) {
                badge.textContent = '⚠️ Perlu Upgrade';
                badge.className = 'px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold font-mono bg-amber-500/20 text-amber-400 border border-amber-500/30';
                if (summary) {
                    summary.textContent = 'Perlu Upgrade';
                    summary.className = 'text-xs sm:text-sm font-mono font-bold text-amber-400 block mt-0.5';
                }
            } else {
                badge.textContent = '✅ Up-to-Date';
                badge.className = 'px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                if (summary) {
                    summary.textContent = 'Sinkron';
                    summary.className = 'text-xs sm:text-sm font-mono font-bold text-emerald-400 block mt-0.5';
                }
            }
        }

        const setText = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val || '-';
        };

        setText('migration-app-version', data.app_version);
        setText('migration-current-revision', data.current);
        setText('migration-head-revision', data.head);
        setText('migration-db-engine', 'SQLite 3 WAL');
        setText('migration-backup-status', 'Tersedia & Siap');
  };

  ns.renderError = function (self, msg) {
        const badge = document.getElementById('migration-status-badge');
        if (badge) {
            badge.textContent = '❌ Gagal Memuat';
            badge.className = 'px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold font-mono bg-red-500/20 text-red-400 border border-red-500/30';
        }
        const content = document.getElementById('migration-status-content');
        if (content) {
            content.innerHTML = `<div class="col-span-full text-center py-4 text-red-400 text-xs">${Utils.escapeHtml(msg)}</div>`;
        }
  };
})();
