// app/static/js/kasir/modules/settings/settings_scheduler_actions.js
(function () {
    window.__TM_SettingsSchedulerParts = window.__TM_SettingsSchedulerParts || {};
    window.__TM_SettingsSchedulerParts.actions = {
    async loadSchedulerStatus() {
        const el = document.getElementById('scheduler-last-runs');
        if (!el) return;
        try {
            const res = await API.request('/api/v1/kasir/settings/scheduler/status');
            const runs = res.last_runs || {};
            const fmt = (id) => {
                const r = runs[id];
                if (!r) return 'belum';
                return `${String(r.at).replace('T', ' ')} ${r.skipped ? 'DILEWATI' : (r.ok ? 'OK' : 'GAGAL')}`;
            };
            el.textContent = `Backup: ${fmt('database_backup')} · Cleanup: ${fmt('cleanup_logs')} · Screenshot: ${fmt('auto_screenshots')}`;
        } catch (_) {
            el.textContent = 'tidak tersedia';
        }
    },

    async saveSchedulerConfig() {
        const backupValue = document.getElementById('scheduler-backup-value')?.value;
        const backupUnit = document.getElementById('scheduler-backup-unit')?.value;
        const cleanupValue = document.getElementById('scheduler-cleanup-value')?.value;
        const cleanupUnit = document.getElementById('scheduler-cleanup-unit')?.value;
        const screenshotEnabled = document.getElementById('scheduler-screenshot-enabled')?.checked ? '1' : '0';
        const screenshotValue = document.getElementById('scheduler-screenshot-value')?.value;
        const screenshotUnit = document.getElementById('scheduler-screenshot-unit')?.value;

        if (!backupValue || parseInt(backupValue) < 1 || !cleanupValue || parseInt(cleanupValue) < 1 || !screenshotValue || parseInt(screenshotValue) < 1) {
            Toast.error('Semua nilai interval harus berupa angka positif.');
            return;
        }

        const btn = document.getElementById('btn-save-scheduler');
        const origContent = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<svg class="w-4 h-4 animate-spin text-black" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
            </svg><span>Menyimpan...</span>`;
        }

        try {
            const res = await API.request('/api/v1/kasir/settings/scheduler', {
                method: 'PUT',
                body: JSON.stringify({
                    backup_value: parseInt(backupValue),
                    backup_unit: backupUnit,
                    cleanup_value: parseInt(cleanupValue),
                    cleanup_unit: cleanupUnit,
                    screenshot_enabled: screenshotEnabled,
                    screenshot_value: parseInt(screenshotValue),
                    screenshot_unit: screenshotUnit
                })
            });

            if (res && res.success) {
                if (typeof Toast !== 'undefined') {
                    Toast.success('Konfigurasi penjadwalan otomatis berhasil disimpan & diterapkan!');
                }
            } else {
                throw new Error(res?.message || 'Gagal menyimpan konfigurasi scheduler');
            }
        } catch (err) {
            Toast.error('Gagal menyimpan scheduler: ' + (err.message || err));
        } finally {
            if (btn) {
                setTimeout(() => {
                    btn.disabled = false;
                    btn.innerHTML = origContent;
                }, 600);
            }
        }
    }
    };
})();
